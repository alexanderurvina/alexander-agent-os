"""Prepare a local allowlisted Sheets projection. Does not publish or connect."""
import argparse
import csv
import json
from pathlib import Path

from aaos_graph import Graph, DEFAULT, POLICY, load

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


def write_table(path, header, rows):
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)


def export(directory):
    graph, policy = Graph(DEFAULT), load(POLICY)
    candidates = {
        (e["origen"], e["relacion"], e["destino"]): e
        for links in graph.edges.values() for _, e in links
    }
    index, relations, capabilities = [], [], []
    for name, triples in CONTEXT.items():
        start = len(relations) + 2
        for origin, relation, target, note in triples:
            edge = candidates[(origin, relation, target)]
            source = edge["fuente"]
            source = source.split(" · ")[0] if source else "Extracto autorizado"
            relations.append([origin, relation, target, source, edge["vigencia"], edge["tipo"], edge["contradiccion"], note])
        index.append([name, f"Relaciones!A{start}:H{len(relations) + 1}", graph.version])
    for intent, rule in policy["intenciones"].items():
        capability = rule["capacidad"]
        agent = policy["capacidad_agente"][capability]
        details = policy["agentes"][agent]
        capabilities.append([intent, capability, agent, details["proveedor"], " / ".join(details["herramientas"]),
                             rule["accion"], rule["delegable"], rule["aprobacion"]])
    directory.mkdir(parents=True, exist_ok=True)
    write_table(directory / "Indice.csv", ["entidad", "rango", "revision_contexto"], index)
    write_table(directory / "Relaciones.csv", ["origen", "relacion", "destino", "procedencia", "vigencia", "tipo",
                                              "contradiccion", "nota_saneada"], relations)
    write_table(directory / "Capacidades.csv", ["intencion", "capacidad", "agente", "proveedor", "herramientas",
                                                "accion", "delegable", "requiere_aprobacion"], capabilities)
    print(json.dumps({"revision": graph.version, "indice": len(index), "relaciones": len(relations),
                      "reglas": len(capabilities), "publicado": False}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    export(parser.parse_args().directory)
