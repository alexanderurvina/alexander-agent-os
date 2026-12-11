"""Propuestas y actualización versionada del conocimiento AAOS. Solo local; no publica.

Flujo: propose/import-csv -> review (titular o QA) -> apply --to REV (carpeta nueva) -> promote REV.
Las revisiones anteriores no se modifican. La bitácora de propuestas es de solo anexado.
"""
import argparse
import csv
from datetime import date, datetime
import hashlib
import json
from pathlib import Path
import shutil

from aaos_graph import Graph, MEMROOT, current_memory, load, normalize

TIPOS = {"HECHO_VERIFICADO", "DECLARACION_DEL_TITULAR", "PENDIENTE_DE_CONFIRMACION", "INFORMACION_HISTORICA",
         "HIPOTESIS", "INFERENCIA", "PREFERENCIA", "OBJETIVO", "CONTRADICCION"}
DECISIONES = {"APROBADA", "RECHAZADA"}


def log_path(root):
    return root / "propuestas" / "PROPUESTAS.jsonl"


def append_event(root, event):
    path = log_path(root)
    path.parent.mkdir(parents=True, exist_ok=True)
    event = {"registrado": datetime.now().astimezone().isoformat(timespec="seconds"), **event}
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(event, ensure_ascii=False) + "\n")
    return event


def proposals(root):
    """Estado actual por propuesta, derivado de la bitácora de eventos."""
    state = {}
    path = log_path(root)
    if not path.exists():
        return state
    for line in path.read_text(encoding="utf-8").splitlines():
        event = json.loads(line)
        if event["evento"] == "PROPUESTA":
            state[event["id"]] = {**event["datos"], "id": event["id"], "estado": event["estado"],
                                  "conflicto_con": event.get("conflicto_con"), "historial": [event["evento"]]}
        elif event["id"] in state:
            state[event["id"]].update({k: v for k, v in event.items() if k not in ("evento", "registrado")})
            state[event["id"]]["historial"].append(event["evento"])
    return state


def current(root):
    return current_memory(root).name


def facts_of(root, revision):
    return load(root / revision / "AFIRMACIONES.json")


def canonical(name, aliases):
    key = normalize(name)
    return aliases.get(key, key)


def propose(root, datos, revision=None):
    revision = revision or current(root)
    for field in ("sujeto", "relacion", "objeto", "dominio", "tipo", "fuente", "proveedor"):
        if not str(datos.get(field) or "").strip():
            raise ValueError(f"Falta {field}")
    if datos["tipo"] not in TIPOS:
        raise ValueError(f"Tipo no admitido: {datos['tipo']}")
    facts = facts_of(root, revision)
    aliases = {normalize(item["alias"]): normalize(item["entidad"]) for item in facts["alias"]}
    triple = tuple(canonical(datos[k], aliases) if k != "relacion" else normalize(datos[k])
                   for k in ("sujeto", "relacion", "objeto"))
    identifier = "PRO-" + hashlib.sha256(json.dumps([*triple, normalize(datos["fuente"])]).encode()).hexdigest()[:12]
    if identifier in proposals(root):
        raise ValueError(f"Propuesta ya registrada: {identifier}")
    estado, conflict = "PROPUESTA", datos.get("contradice") or None
    for record in facts["afirmaciones"]:
        subject, obj = (canonical(name, aliases) for name in record["entidades"])
        same_head = (subject, normalize(record["relacion"])) == triple[:2]
        if same_head and obj == triple[2]:
            estado, conflict = "DUPLICADA", record["id"]
            break
        if same_head and conflict is None:
            conflict = record["id"]  # misma relación funcional con objeto distinto: decidir explícitamente
    return append_event(root, {"evento": "PROPUESTA", "id": identifier, "estado": estado, "conflicto_con": conflict,
                               "revision_base": revision, "datos": datos})


def review(root, identifier, decision, revisor, nota=""):
    item = proposals(root).get(identifier)
    if not item:
        raise ValueError("Propuesta inexistente")
    if decision not in DECISIONES or item["estado"] not in ("PROPUESTA",):
        raise ValueError(f"No se puede pasar de {item['estado']} a {decision}")
    if not revisor.strip():
        raise ValueError("Falta revisor")
    return append_event(root, {"evento": "REVISION", "id": identifier, "estado": decision, "revisor": revisor,
                               "nota_revision": nota})


def node_id(label):
    return "ctx_" + hashlib.sha256(label.encode()).hexdigest()[:16]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def apply(root, target, base=None):
    base = base or current(root)
    source, destination = root / base, root / target
    if destination.exists():
        raise FileExistsError(f"La revisión {target} ya existe; no se sobrescribe")
    pending = [p for p in proposals(root).values() if p["estado"] == "APROBADA"]
    if not pending:
        raise ValueError("No hay propuestas aprobadas pendientes de aplicar")
    Graph(source)  # valida la base antes de copiar
    shutil.copytree(source, destination, ignore=shutil.ignore_patterns("cache"))
    graph = load(destination / "graph.json")
    facts = load(destination / "AFIRMACIONES.json")
    labels = {node["id"]: node["label"] for node in graph["nodes"]}
    by_id = {record["id"]: record for record in facts["afirmaciones"]}
    today = date.today().isoformat()
    applied = []
    for item in pending:
        for label in (item["sujeto"], item["objeto"]):
            if node_id(label) not in labels:
                graph["nodes"].append({"id": node_id(label), "label": label, "layer": "contexto", "area": item["dominio"]})
                labels[node_id(label)] = label
        key = [node_id(item["sujeto"]), item["relacion"], node_id(item["objeto"])]
        record_id = hashlib.sha256(json.dumps(key).encode()).hexdigest()[:20]
        case = None
        if item.get("conflicto_con") in by_id:
            other = by_id[item["conflicto_con"]]
            case = other["contradiccion"] or f"CASO-{item['id']}"
            other["contradiccion"] = case
        graph["links"].append({"source": key[0], "target": key[2], "relation": item["relacion"], "area": item["dominio"],
                               "layer": "contexto", "source_file": item["fuente"], "note": item.get("nota", ""),
                               "reviewed": today, "propuesta": item["id"]})
        record = {"id": record_id, "entidades": [item["sujeto"], item["objeto"]], "relacion": item["relacion"],
                  "dominio": item["dominio"], "procedencia": item["fuente"], "nota_original": item.get("nota", ""),
                  "tipo": item["tipo"], "fecha_acontecimiento": item.get("fecha_acontecimiento"),
                  "fecha_origen": None, "fecha_registro": today, "fecha_revision": today,
                  "vigencia": "VIGENTE" if item["tipo"] == "HECHO_VERIFICADO" else "NO_CONFIRMADA",
                  "evidencia": f"PROPUESTA_APROBADA:{item['id']}", "contradiccion": case}
        facts["afirmaciones"].append(record)
        by_id[record_id] = record
        applied.append({"propuesta": item["id"], "afirmacion": record_id, "revisor": item.get("revisor"),
                        "contradiccion": case})
    facts["revision"] = target
    (destination / "graph.json").write_text(json.dumps(graph, ensure_ascii=False), encoding="utf-8")
    (destination / "AFIRMACIONES.json").write_text(json.dumps(facts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (destination / "ADICIONES.json").write_text(json.dumps({"revision": target, "revision_anterior": base,
                                                            "aplicadas": applied}, ensure_ascii=False, indent=2) + "\n",
                                                encoding="utf-8")
    manifest = load(destination / "MANIFEST.json")
    manifest.update({"revision": target, "fecha": today, "revision_anterior": base, "publicacion_contextual": None})
    names = set(manifest["archivos"]) | {"ADICIONES.json"}
    manifest["archivos"] = {name: sha(destination / name) for name in sorted(names) if (destination / name).exists()}
    (destination / "MANIFEST.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    Graph(destination)
    for entry in applied:
        append_event(root, {"evento": "APLICADA", "id": entry["propuesta"], "estado": "APLICADA", "revision_destino": target})
    return {"revision": target, "base": base, "aplicadas": len(applied), "vigente": current(root)}


def promote(root, revision):
    graph = Graph(root / revision)
    previous = current(root)
    pointer = {"revision": graph.version, "anterior": previous, "fecha": date.today().isoformat(),
               "sha256_graph": load(root / revision / "MANIFEST.json")["archivos"]["graph.json"]}
    (root / "VIGENTE.json").write_text(json.dumps(pointer, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return pointer


def import_csv(root, path):
    """Importa filas PROPUESTA exportadas de la pestaña Propuestas del índice privado."""
    created = []
    with Path(path).open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            if (row.get("estado") or "PROPUESTA").strip() != "PROPUESTA":
                continue
            datos = {k: (row.get(k) or "").strip() for k in ("sujeto", "relacion", "objeto", "dominio", "tipo",
                                                             "fuente", "nota", "proveedor", "contradice")}
            datos["contradice"] = datos["contradice"] or None
            created.append(propose(root, datos)["id"])
    return created


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--root", type=Path, default=MEMROOT)
    sub = cli.add_subparsers(dest="command", required=True)
    p = sub.add_parser("propose")
    for field in ("sujeto", "relacion", "objeto", "dominio", "tipo", "fuente", "proveedor"):
        p.add_argument(f"--{field}", required=True)
    p.add_argument("--nota", default="")
    p.add_argument("--contradice")
    p.add_argument("--fecha-acontecimiento", dest="fecha_acontecimiento")
    sub.add_parser("list")
    r = sub.add_parser("review")
    r.add_argument("id")
    r.add_argument("--decision", required=True, choices=sorted(DECISIONES))
    r.add_argument("--revisor", required=True)
    r.add_argument("--nota", default="")
    a = sub.add_parser("apply")
    a.add_argument("--to", required=True)
    a.add_argument("--from", dest="base")
    pr = sub.add_parser("promote")
    pr.add_argument("revision")
    i = sub.add_parser("import-csv")
    i.add_argument("path", type=Path)
    args = cli.parse_args()
    if args.command == "propose":
        keys = ("sujeto", "relacion", "objeto", "dominio", "tipo", "fuente", "proveedor", "nota", "contradice",
                "fecha_acontecimiento")
        result = propose(args.root, {k: getattr(args, k) for k in keys})
    elif args.command == "list":
        result = list(proposals(args.root).values())
    elif args.command == "review":
        result = review(args.root, args.id, args.decision, args.revisor, args.nota)
    elif args.command == "apply":
        result = apply(args.root, args.to, args.base)
    elif args.command == "promote":
        result = promote(args.root, args.revision)
    else:
        result = import_csv(args.root, args.path)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
