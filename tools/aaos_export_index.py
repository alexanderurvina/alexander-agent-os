"""Prepare local Sheets projections of the AAOS graph. Does not publish or connect.

--completo exporta toda la capa contextual autorizada (afirmaciones, alias, contradicciones)
con un índice de adyacencia para lectura selectiva por rangos A1. Sin argumentos conserva el
índice candidato anterior de 4 entidades.
"""
import argparse
import csv
from collections import defaultdict
import hashlib
import json
from pathlib import Path

from aaos_graph import Graph, DEFAULT, POLICY, load, normalize

CONTEXT = {
    "Tectra": [
        ("Alexander", "desarrolló", "Tectra", "Seguimiento de materiales, avance y presupuesto de obra, 2025."),
        ("Tectra", "herramienta", "Excel", "Excel documentado como herramienta del proyecto."),
    ],
    "RVFLW": [
        ("Alexander", "proyecto artístico", "RVFLW", "Proyecto creativo declarado."),
        ("RVFLW", "producción con", "FL Studio", "Herramienta declarada; lanzamientos sin confirmar."),
    ],
    "Nike": [
        ("Alexander", "trabajó en", "Nike", "El perfil conserva abierta la fecha de salida."),
        ("Nike", "salida reportada", "Julio de 2026", "Reporte histórico en discrepancia; fecha no confirmada."),
    ],
    "Migración a España": [
        ("Alexander", "considera", "Migración a España", "Objetivo declarado; calendario sin confirmar."),
    ],
}
REL_HEADER = ["entidad_indice", "id", "sujeto", "relacion", "objeto", "vecino", "dominio", "tipo", "vigencia",
              "evidencia", "contradiccion", "fecha_acontecimiento", "fecha_registro", "fecha_revision",
              "procedencia", "nota", "revision"]
PROPUESTAS_HEADER = ["id", "fecha", "proveedor", "sujeto", "relacion", "objeto", "dominio", "tipo", "fuente",
                     "nota", "contradice", "estado", "revision_destino"]
NOTE_LIMIT = 240


def write_table(path, header, rows):
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)


def capability_rows(policy):
    rows = []
    for intent, rule in policy["intenciones"].items():
        capability = rule["capacidad"]
        agent = policy["capacidad_agente"][capability]
        details = policy["agentes"][agent]
        rows.append([intent, capability, agent, details["proveedor"], " / ".join(details["herramientas"]),
                     rule["accion"], rule["delegable"], rule["aprobacion"]])
    return rows


def export(directory):
    graph, policy = Graph(DEFAULT), load(POLICY)
    candidates = {
        (e["origen"], e["relacion"], e["destino"]): e
        for links in graph.edges.values() for _, e in links
    }
    index, relations = [], []
    for name, triples in CONTEXT.items():
        start = len(relations) + 2
        for origin, relation, target, note in triples:
            edge = candidates[(origin, relation, target)]
            source = edge["fuente"]
            source = source.split(" · ")[0] if source else "Extracto autorizado"
            relations.append([origin, relation, target, source, edge["vigencia"], edge["tipo"], edge["contradiccion"], note])
        index.append([name, f"Relaciones!A{start}:H{len(relations) + 1}", graph.version])
    directory.mkdir(parents=True, exist_ok=True)
    write_table(directory / "Indice.csv", ["entidad", "rango", "revision_contexto"], index)
    write_table(directory / "Relaciones.csv", ["origen", "relacion", "destino", "procedencia", "vigencia", "tipo",
                                              "contradiccion", "nota_saneada"], relations)
    write_table(directory / "Capacidades.csv", ["intencion", "capacidad", "agente", "proveedor", "herramientas",
                                                "accion", "delegable", "requiere_aprobacion"], capability_rows(policy))
    return {"revision": graph.version, "indice": len(index), "relaciones": len(relations),
            "reglas": len(policy["intenciones"]), "publicado": False}


def sanitized(note):
    first = (note or "").split(" | ")[0].strip()
    return first if len(first) <= NOTE_LIMIT else first[:NOTE_LIMIT - 1].rstrip() + "…"


def export_full(directory, memory=DEFAULT):
    """Toda la capa contextual: cada afirmación figura bajo sus dos entidades."""
    manifest = load(memory / "MANIFEST.json")
    facts = load(memory / "AFIRMACIONES.json")
    Graph(memory)  # valida huellas y revisión antes de exportar
    policy = load(POLICY)
    revision = facts["revision"]
    aliases = defaultdict(list)
    for item in facts["alias"]:
        aliases[item["entidad"]].append(item["alias"])
    by_entity = defaultdict(list)
    for record in facts["afirmaciones"]:
        subject, obj = record["entidades"]
        for entity, neighbor in ((subject, obj), (obj, subject)):
            by_entity[entity].append([
                entity, record["id"], subject, record["relacion"], obj, neighbor, record["dominio"],
                record["tipo"], record["vigencia"], record["evidencia"], record["contradiccion"] or "",
                record["fecha_acontecimiento"] or "", record["fecha_registro"] or "", record["fecha_revision"] or "",
                record["procedencia"], sanitized(record["nota_original"]), revision,
            ])
    relations, entities = [], []
    for entity in sorted(by_entity, key=normalize):
        rows = by_entity[entity]
        start = len(relations) + 2
        relations.extend(rows)
        end = len(relations) + 1
        domains = sorted({row[6] for row in rows})
        neighbors = sorted({row[5] for row in rows}, key=normalize)
        entities.append([entity, " / ".join(aliases.get(entity, [])), " / ".join(domains), len(rows),
                         f"Relaciones!A{start}:Q{end}", " / ".join(neighbors)])
    cases = defaultdict(list)
    for position, row in enumerate(relations, start=2):
        if row[10]:
            cases[row[10]].append(position)
    contradictions = [[case, " / ".join(sorted({relations[r - 2][1] for r in rows})),
                       ",".join(f"Relaciones!A{r}:Q{r}" for r in rows)] for case, rows in sorted(cases.items())]
    covered = {row[1] for row in relations}
    assert covered == {record["id"] for record in facts["afirmaciones"]}, "Cobertura incompleta"
    graph_sha = manifest["archivos"]["graph.json"]
    facts_sha = manifest["archivos"]["AFIRMACIONES.json"]
    manifest_rows = [
        ["revision", revision], ["fecha", manifest["fecha"]], ["sha256_graph", graph_sha],
        ["sha256_afirmaciones", facts_sha], ["entidades", len(entities)], ["afirmaciones", len(facts["afirmaciones"])],
        ["filas_relaciones", len(relations)], ["contradicciones", len(contradictions)],
        ["revision_capacidades", policy["revision"]], ["vigente", "SI"],
        ["consulta", "1) Leer Manifiesto y Entidades. 2) Resolver entidad o alias. 3) Leer solo su rango de "
                     "Relaciones; para 2 saltos, los rangos de vecinos dentro del presupuesto. 4) Si hay "
                     "contradicción, leer ambos rangos de Contradicciones. 5) Citar id, procedencia, vigencia y revisión."],
        ["no_incluye", "Capa técnica de código (94 nodos); consultar localmente con Graphify u OpenClaw aaos-graph."],
    ]
    directory.mkdir(parents=True, exist_ok=True)
    write_table(directory / "Manifiesto.csv", ["clave", "valor"], manifest_rows)
    write_table(directory / "Entidades.csv", ["entidad", "alias", "dominio", "grado", "rango", "vecinos"], entities)
    write_table(directory / "Relaciones.csv", REL_HEADER, relations)
    write_table(directory / "Contradicciones.csv", ["caso", "ids", "rangos"], contradictions)
    write_table(directory / "Capacidades.csv", ["intencion", "capacidad", "agente", "proveedor", "herramientas",
                                                "accion", "delegable", "requiere_aprobacion"], capability_rows(policy))
    write_table(directory / "Propuestas.csv", PROPUESTAS_HEADER, [])
    digest = hashlib.sha256()
    for name in ("Manifiesto", "Entidades", "Relaciones", "Contradicciones", "Capacidades", "Propuestas"):
        digest.update((directory / f"{name}.csv").read_bytes())
    return {"revision": revision, "entidades": len(entities), "afirmaciones": len(covered),
            "filas_relaciones": len(relations), "contradicciones": len(contradictions),
            "reglas": len(policy["intenciones"]), "sha256_proyeccion": digest.hexdigest().upper(), "publicado": False}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--completo", action="store_true", help="Exportar toda la capa contextual autorizada")
    parser.add_argument("--memory", type=Path, default=DEFAULT)
    options = parser.parse_args()
    result = export_full(options.directory, options.memory) if options.completo else export(options.directory)
    print(json.dumps(result, ensure_ascii=False))
