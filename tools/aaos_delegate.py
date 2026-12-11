"""Conecta AAOS-ROUTE-1 con COLA_TAREAS (contrato existente). No crea otro orquestador.

- task_row(): convierte una ruta delegable en la fila A:L de COLA_TAREAS.
- Bandeja local (SALIDA.jsonl) para superficies sin conector de Sheets (OpenClaw). Un agente con
  Composio (A05 en Claude Code o Codex) la registra en COLA_TAREAS tras comprobar que el ID no existe.
- Recibos (RECIBOS.jsonl): copia local del RESULT/STATUS leído por ID, para consulta desde OpenClaw.
La escritura remota siempre se hace por el canal autorizado; este módulo solo toca archivos locales.
"""
import argparse
from argparse import Namespace
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re

from aaos_graph import MEMROOT, current_memory, load, normalize, run

HEADER = ["TASK_ID", "CREATED_AT", "REQUESTER", "ASSIGNEE", "TITLE", "INSTRUCTIONS", "DEPENDS_ON", "RESULT",
          "QA_STATUS", "STATUS", "SLA_MINUTES", "HEARTBEAT_AT"]
QUEUE = {"spreadsheet_id": "1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M", "sheet": "COLA_TAREAS"}
REQUESTERS = {"ChatGPT", "Claude", "OpenClaw", "Codex", "ClaudeCode"}
DEFAULT_SLA = {"A01": 1440, "A02": 1440, "A03": 2880, "A04": 1440, "A05": 1440, "QA": 1440}
ASSIGNEE = {"A01": "Claude", "A02": "Claude", "A03": "Claude", "A04": "ChatGPT", "A05": "Codex", "QA": "ChatGPT"}
FORBIDDEN = ("postula", "envia", "envía", "publica", "contacta", "compra", "paga", "transfiere")


def base_dir(root=MEMROOT):
    return root.parent / "delegaciones"


def task_id(agent, objective, requester):
    digest = hashlib.sha256(f"{agent}|{normalize(objective)}|{requester}".encode()).hexdigest()[:8].upper()
    return f"AAOS-{agent}-{digest}"


def task_row(route, objective, requester, criterio, sla=None, now=None):
    """Fila COLA_TAREAS para una ruta delegable. Rechaza acciones externas y rutas sin agente."""
    if requester not in REQUESTERS:
        raise ValueError(f"Superficie solicitante no reconocida: {requester}")
    if not route.get("proponer_tarea"):
        raise ValueError("La ruta no es delegable; responder directamente o recuperar contexto.")
    if route.get("error_recuperacion"):
        raise ValueError(f"Ruta con error: {route['error_recuperacion']}")
    if any(word in normalize(objective) for word in map(normalize, FORBIDDEN)):
        raise ValueError("Acción externa o irreversible: requiere autorización específica fuera de la cola.")
    if not criterio.strip():
        raise ValueError("Falta criterio de aceptación")
    agent = route["agente"]
    created = (now or datetime.now(timezone.utc)).isoformat(timespec="seconds").replace("+00:00", "Z")
    identifier = task_id(agent, objective, requester)
    evidence = [{"id_relacion": f"{e['origen']}|{e['relacion']}|{e['destino']}", "fuente": e["fuente"],
                 "vigencia": e["vigencia"], "contradiccion": e["contradiccion"]} for e in route["evidencias"]][:8]
    instructions = {
        "agente": agent, "ruta": route["revision_capacidades"], "intencion": route["intencion"],
        "objetivo": objective.strip(), "criterio_aceptacion": criterio.strip(),
        "herramientas_permitidas": route["herramientas_propuestas"],
        "contexto": {"revision_grafo": route["version_grafo"], "evidencias": evidence},
        "destino": "RESULT de esta fila (JSON breve con entregable o enlace privado, evidencia y bloqueos)",
        "restricciones": "Sin contacto externo, postulaciones, publicación, cambios de permisos ni escrituras fuera de "
                         "RESULT, STATUS y HEARTBEAT_AT de esta fila. Si falta una capacidad, dejar BLOCKED con motivo.",
        "idempotencia": identifier.lower(),
    }
    qa = "PENDING" if route["requiere_aprobacion"] else "NOT_REQUIRED"
    return [identifier, created, requester, ASSIGNEE[agent], f"[{agent}] {objective.strip()[:120]}",
            json.dumps(instructions, ensure_ascii=False), "", "", qa, "PENDING", str(sla or DEFAULT_SLA[agent]), ""]



def append_jsonl(path, record):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=False) + "\n")


def read_jsonl(path):
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []


def transport(row):
    """Carga exacta para el canal autorizado (Composio): verificar ausencia, anexar y confirmar."""
    return {
        "canal": "Composio, Google Sheets de la cuenta AAOS (mismo canal autorizado en AAOS-GPT-02)",
        "1_verificar": {"herramienta": "GOOGLESHEETS_BATCH_GET", "spreadsheet_id": QUEUE["spreadsheet_id"],
                        "ranges": [f"{QUEUE['sheet']}!A:A"], "condicion": f"{row[0]} no aparece en la columna A"},
        "2_anexar": {"herramienta": "GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND",
                     "spreadsheetId": QUEUE["spreadsheet_id"], "range": f"{QUEUE['sheet']}!A:L",
                     "valueInputOption": "RAW", "insertDataOption": "INSERT_ROWS", "values": [row]},
        "3_confirmar": {"herramienta": "aaos_delegate", "action": "sent", "taskId": row[0],
                        "range": "updates.updatedRange devuelto por el paso 2"},
    }


def delegate(text, objective, requester, criterio, root=MEMROOT, budget=2400):
    route = run(Namespace(text=text, mode="route", to=None, budget=budget, memory=current_memory(root),
                          expected=None, limit=8, depth=2))
    row = task_row(route, objective, requester, criterio)
    outbox = base_dir(root) / "SALIDA.jsonl"
    queued = [item["row"] for item in read_jsonl(outbox) if item["row"][0] == row[0]]
    if queued:
        if not any(item["row"][0] == row[0] for item in pending(root)):
            return {"estado": "YA_ENVIADA", "task_id": row[0], "consulta": "aaos_delegate action=status"}
        return {"estado": "YA_EN_BANDEJA", "task_id": row[0], "transporte": transport(queued[0])}
    append_jsonl(outbox, {"registrado": datetime.now().astimezone().isoformat(timespec="seconds"), "row": row,
                          "cola": QUEUE, "enviado": False})
    return {"estado": "EN_BANDEJA_LOCAL", "task_id": row[0], "agente": route["agente"], "asignado": row[3],
            "transporte": transport(row),
            "siguiente": "Ejecuta transporte 1-3 en este turno; si Composio no está disponible, A05 lo hace."}


def pending(root=MEMROOT):
    sent = {item["task_id"] for item in read_jsonl(base_dir(root) / "ENVIADOS.jsonl")}
    return [item for item in read_jsonl(base_dir(root) / "SALIDA.jsonl") if item["row"][0] not in sent]


def mark_sent(identifier, updated_range, root=MEMROOT):
    if not re.fullmatch(r"COLA_TAREAS!A\d+:L\d+", updated_range or ""):
        raise ValueError("Rango de confirmación inválido")
    if not any(item["row"][0] == identifier for item in read_jsonl(base_dir(root) / "SALIDA.jsonl")):
        raise ValueError("La tarea no está en la bandeja local")
    if not any(item["row"][0] == identifier for item in pending(root)):
        return {"task_id": identifier, "estado": "YA_ENVIADA"}
    append_jsonl(base_dir(root) / "ENVIADOS.jsonl", {"task_id": identifier, "rango": updated_range,
                                                     "confirmado": datetime.now().astimezone().isoformat(timespec="seconds")})
    return {"task_id": identifier, "estado": "EN_COLA_TAREAS", "rango": updated_range}


def record_receipt(row, root=MEMROOT):
    """Guarda el estado leído por ID desde COLA_TAREAS (fila A:L completa)."""
    if len(row) < 10 or not str(row[0]).startswith("AAOS-"):
        raise ValueError("Fila de COLA_TAREAS inválida")
    padded = list(row) + [""] * (len(HEADER) - len(row))
    receipt = dict(zip(HEADER, padded))
    receipt["leido"] = datetime.now().astimezone().isoformat(timespec="seconds")
    append_jsonl(base_dir(root) / "RECIBOS.jsonl", receipt)
    return receipt


def status(identifier, root=MEMROOT):
    receipts = [r for r in read_jsonl(base_dir(root) / "RECIBOS.jsonl") if r["TASK_ID"] == identifier]
    if receipts:
        last = receipts[-1]
        return {"task_id": identifier, "status": last["STATUS"], "qa": last["QA_STATUS"], "result": last["RESULT"],
                "leido": last["leido"], "fuente": "COLA_TAREAS por ID (copia local del último recibo)"}
    if any(item["row"][0] == identifier for item in pending(root)):
        return {"task_id": identifier, "status": "EN_BANDEJA_LOCAL"}
    return {"task_id": identifier, "status": "DESCONOCIDO"}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--root", type=Path, default=MEMROOT)
    sub = cli.add_subparsers(dest="command", required=True)
    d = sub.add_parser("delegate")
    d.add_argument("text")
    d.add_argument("--objetivo", required=True)
    d.add_argument("--solicitante", required=True, choices=sorted(REQUESTERS))
    d.add_argument("--criterio", required=True)
    sub.add_parser("pending")
    s = sub.add_parser("sent")
    s.add_argument("task_id")
    s.add_argument("--rango", required=True)
    r = sub.add_parser("receipt")
    r.add_argument("row_json", help="Fila A:L de COLA_TAREAS como JSON")
    e = sub.add_parser("status")
    e.add_argument("task_id")
    args = cli.parse_args()
    if args.command == "delegate":
        result = delegate(args.text, args.objetivo, args.solicitante, args.criterio, args.root)
    elif args.command == "pending":
        result = pending(args.root)
    elif args.command == "sent":
        result = mark_sent(args.task_id, args.rango, args.root)
    elif args.command == "receipt":
        result = record_receipt(json.loads(args.row_json), args.root)
    else:
        result = status(args.task_id, args.root)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
