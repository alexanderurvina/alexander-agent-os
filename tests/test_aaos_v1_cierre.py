"""Pruebas sintéticas locales del cierre V1.0: índice completo, propuestas versionadas y delegación."""
import csv
import io
from argparse import Namespace
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))

import aaos_delegate  # noqa: E402
import aaos_export_index  # noqa: E402
import aaos_graph  # noqa: E402
import aaos_knowledge  # noqa: E402

FACTS = [
    ("Alexander", "trabajó en", "Nike", "DECLARACION_DEL_TITULAR", "NIKE-SALIDA"),
    ("Nike", "salida reportada", "Julio de 2026", "CONTRADICCION", "NIKE-SALIDA"),
    ("Alexander", "desarrolló", "Tectra", "DECLARACION_DEL_TITULAR", None),
    ("Tectra", "herramienta", "Excel", "PENDIENTE_DE_CONFIRMACION", None),
    ("Alexander", "considera", "Migración a España", "OBJETIVO", None),
]


def table(path, mapping=True):
    text = io.StringIO(path.read_text(encoding="utf-8"))
    return list(csv.DictReader(text)) if mapping else list(csv.reader(text))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def build_memory(root, revision="T-1"):
    folder = root / revision
    folder.mkdir(parents=True)
    labels = sorted({name for fact in FACTS for name in (fact[0], fact[2])})
    nodes = [{"id": aaos_knowledge.node_id(label), "label": label, "layer": "contexto", "area": "Prueba"}
             for label in labels]
    links, records = [], []
    for subject, relation, obj, kind, case in FACTS:
        links.append({"source": aaos_knowledge.node_id(subject), "target": aaos_knowledge.node_id(obj),
                      "relation": relation, "layer": "contexto", "source_file": "FUENTE_SINTETICA",
                      "note": f"Nota {relation} | También: otra fuente"})
        records.append({"id": hashlib.sha256(f"{subject}{relation}{obj}".encode()).hexdigest()[:20],
                        "entidades": [subject, obj], "relacion": relation, "dominio": "Prueba",
                        "procedencia": "FUENTE_SINTETICA", "nota_original": f"Nota {relation}", "tipo": kind,
                        "fecha_acontecimiento": None, "fecha_origen": None, "fecha_registro": "2026-12-09",
                        "fecha_revision": "2026-12-10", "vigencia": "NO_CONFIRMADA",
                        "evidencia": "REGISTRO_RECUPERADO", "contradiccion": case})
    (folder / "graph.json").write_text(json.dumps({"nodes": nodes, "links": links, "graph": {}}), encoding="utf-8")
    facts = {"revision": revision, "alias": [{"entidad": "Alexander", "alias": "Urvina"}], "afirmaciones": records}
    (folder / "AFIRMACIONES.json").write_text(json.dumps(facts, ensure_ascii=False), encoding="utf-8")
    manifest = {"revision": revision, "fecha": "2026-12-10", "archivos": {
        "graph.json": sha(folder / "graph.json"), "AFIRMACIONES.json": sha(folder / "AFIRMACIONES.json")}}
    (folder / "MANIFEST.json").write_text(json.dumps(manifest), encoding="utf-8")
    (root / "VIGENTE.json").write_text(json.dumps({"revision": revision}), encoding="utf-8")
    return folder


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name) / "memoria-contextual"
        self.folder = build_memory(self.root)

    def tearDown(self):
        self.tmp.cleanup()


class FullIndex(Base):
    def test_every_fact_is_reachable_from_both_entities(self):
        out = Path(self.tmp.name) / "indice"
        result = aaos_export_index.export_full(out, self.folder)
        self.assertEqual((result["afirmaciones"], result["filas_relaciones"]), (5, 10))
        entities = {row["entidad"]: row for row in table(out / "Entidades.csv")}
        relations = table(out / "Relaciones.csv", mapping=False)
        start, end = map(int, re.fullmatch(r"Relaciones!A(\d+):Q(\d+)", entities["Nike"]["rango"]).groups())
        nike = relations[start - 1:end]
        self.assertTrue(all(row[0] == "Nike" for row in nike))
        self.assertEqual({row[10] for row in nike}, {"NIKE-SALIDA"})
        self.assertEqual(entities["Alexander"]["alias"], "Urvina")
        self.assertNotIn("También", (out / "Relaciones.csv").read_text(encoding="utf-8"))
        cases = table(out / "Contradicciones.csv")
        self.assertEqual(len(cases[0]["rangos"].split(",")), 4)


class Knowledge(Base):
    def proposal(self, **extra):
        data = {"sujeto": "Tectra", "relacion": "herramienta", "objeto": "Power BI", "dominio": "Trayectoria",
                "tipo": "DECLARACION_DEL_TITULAR", "fuente": "Alexander en chat 2026-12-10", "proveedor": "Claude",
                "nota": "Prueba sintética", "contradice": None}
        data.update(extra)
        return aaos_knowledge.propose(self.root, data)

    def test_duplicate_through_alias_is_not_applicable(self):
        event = self.proposal(sujeto="Urvina", relacion="desarrolló", objeto="Tectra")
        self.assertEqual(event["estado"], "DUPLICADA")
        with self.assertRaises(ValueError):
            aaos_knowledge.review(self.root, event["id"], "APROBADA", "QA")

    def test_versioned_apply_keeps_previous_revision_and_marks_contradiction(self):
        before = {name: sha(self.folder / name) for name in ("graph.json", "AFIRMACIONES.json", "MANIFEST.json")}
        event = self.proposal()
        self.assertIsNotNone(event["conflicto_con"])  # misma relación funcional con otro objeto
        rejected = self.proposal(objeto="Tableau", fuente="otra")
        aaos_knowledge.review(self.root, rejected["id"], "RECHAZADA", "Alexander")
        aaos_knowledge.review(self.root, event["id"], "APROBADA", "Alexander", "Confirmado")
        result = aaos_knowledge.apply(self.root, "T-2")
        self.assertEqual((result["aplicadas"], result["vigente"]), (1, "T-1"))
        self.assertEqual(before, {name: sha(self.folder / name) for name in before})
        graph = aaos_graph.Graph(self.root / "T-2")
        self.assertEqual(graph.version, "T-2")
        facts = json.loads((self.root / "T-2" / "AFIRMACIONES.json").read_text(encoding="utf-8"))
        cases = [r["contradiccion"] for r in facts["afirmaciones"] if r["relacion"] == "herramienta"]
        self.assertEqual(len(cases), 2)
        self.assertEqual(len(set(cases)), 1)
        self.assertNotIn("Tableau", json.dumps(facts, ensure_ascii=False))
        with self.assertRaises(FileExistsError):
            aaos_knowledge.apply(self.root, "T-2")
        aaos_knowledge.promote(self.root, "T-2")
        self.assertEqual(aaos_graph.current_memory(self.root).name, "T-2")
        states = {p["id"]: p["estado"] for p in aaos_knowledge.proposals(self.root).values()}
        self.assertEqual(states[event["id"]], "APLICADA")


class Delegation(Base):
    def route(self, text):
        return aaos_graph.run(Namespace(text=text, mode="route", to=None, budget=2400, memory=self.folder,
                                        expected=None, limit=8, depth=2))

    def test_coordinator_and_explicit_target(self):
        route = self.route("A01, asigna a A05 una verificación del manifiesto de AAOS")
        self.assertEqual((route["intencion"], route["agente"], route["error_recuperacion"]), ("OPERACION", "A05", None))

    def test_simple_question_is_not_queued(self):
        route = self.route("¿Qué hora es en Madrid?")
        self.assertEqual(route["intencion"], "CONSULTA_SIMPLE")
        with self.assertRaises(ValueError):
            aaos_delegate.task_row(route, "x", "OpenClaw", "y")

    def test_row_matches_queue_contract_and_blocks_external_actions(self):
        route = self.route("Delega a A03 una propuesta para Tectra")
        row = aaos_delegate.task_row(route, "Borrador de propuesta para Tectra", "ChatGPT", "Una página con alcance")
        self.assertEqual(len(row), len(aaos_delegate.HEADER))
        self.assertEqual((row[3], row[8], row[9]), ("Claude", "PENDING", "PENDING"))
        instructions = json.loads(row[5])
        self.assertEqual((instructions["agente"], instructions["ruta"]), ("A03", "AAOS-ROUTE-1"))
        self.assertEqual(row[0], aaos_delegate.task_row(route, "Borrador de propuesta para Tectra", "ChatGPT",
                                                         "otro criterio")[0])
        with self.assertRaises(ValueError):
            aaos_delegate.task_row(route, "Envía la propuesta al cliente", "ChatGPT", "ok")

    def test_outbox_receipt_status_cycle(self):
        out = aaos_delegate.delegate("A01, asigna a A05 revisar el manifiesto de AAOS", "Revisar manifiesto",
                                     "OpenClaw", "SHA coincide", self.root)
        again = aaos_delegate.delegate("A01, asigna a A05 revisar el manifiesto de AAOS", "Revisar manifiesto",
                                       "OpenClaw", "SHA coincide", self.root)
        self.assertEqual(again["estado"], "YA_EN_BANDEJA")
        identifier = out["task_id"]
        append = out["transporte"]["2_anexar"]
        self.assertEqual((append["spreadsheetId"], append["range"]), (aaos_delegate.QUEUE["spreadsheet_id"],
                                                                      "COLA_TAREAS!A:L"))
        self.assertEqual(append["values"][0][0], identifier)
        self.assertEqual(again["transporte"]["2_anexar"]["values"], append["values"])
        self.assertEqual(aaos_delegate.status(identifier, self.root)["status"], "EN_BANDEJA_LOCAL")
        with self.assertRaises(ValueError):
            aaos_delegate.mark_sent(identifier, "Hoja 1!A1", self.root)
        with self.assertRaises(ValueError):
            aaos_delegate.mark_sent("AAOS-A05-NOEXISTE", "COLA_TAREAS!A8:L8", self.root)
        sent = aaos_delegate.mark_sent(identifier, "COLA_TAREAS!A8:L8", self.root)
        self.assertEqual(sent["estado"], "EN_COLA_TAREAS")
        self.assertEqual(aaos_delegate.mark_sent(identifier, "COLA_TAREAS!A9:L9", self.root)["estado"], "YA_ENVIADA")
        self.assertEqual(aaos_delegate.pending(self.root), [])
        self.assertEqual(aaos_delegate.delegate("A01, asigna a A05 revisar el manifiesto de AAOS", "Revisar manifiesto",
                                                "OpenClaw", "SHA coincide", self.root)["estado"], "YA_ENVIADA")
        aaos_delegate.record_receipt([identifier, "", "OpenClaw", "Codex", "t", "{}", "", '{"ok":true}',
                                      "NOT_REQUIRED", "DONE", "60", ""], self.root)
        receipt = aaos_delegate.status(identifier, self.root)
        self.assertEqual((receipt["status"], receipt["result"]), ("DONE", '{"ok":true}'))


class McpEndpoint(unittest.TestCase):
    def test_lists_both_tools_and_rejects_bad_task_id(self):
        requests = [
            {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18"}},
            {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
            {"jsonrpc": "2.0", "id": 3, "method": "tools/call",
             "params": {"name": "aaos_delegate", "arguments": {"action": "status", "taskId": "x"}}},
        ]
        payload = "".join(json.dumps(r) + "\n" for r in requests)
        done = subprocess.run([sys.executable, str(TOOLS / "aaos_graph_mcp.py")], input=payload, text=True,
                              capture_output=True, cwd=TOOLS, timeout=60)
        responses = [json.loads(line) for line in done.stdout.splitlines()]
        names = [tool["name"] for tool in responses[1]["result"]["tools"]]
        self.assertEqual(names, ["aaos_graph_route", "aaos_delegate"])
        self.assertTrue(responses[2]["result"]["isError"])


if __name__ == "__main__":
    unittest.main()
