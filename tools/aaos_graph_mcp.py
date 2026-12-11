"""AAOS JSON-RPC MCP endpoint, stdio only. Graph route (read-only) and local delegation outbox."""
from argparse import Namespace
import json
import sys

from aaos_delegate import delegate, mark_sent, record_receipt, status
from aaos_graph import current_memory, run

TOOL = {
    "name": "aaos_graph_route",
    "description": "Read bounded AAOS graph evidence or propose a route. No external actions.",
    "annotations": {"readOnlyHint": True, "destructiveHint": False, "openWorldHint": False},
    "inputSchema": {
        "type": "object",
        "properties": {
            "text": {"type": "string", "maxLength": 600},
            "mode": {"type": "string", "enum": ["route", "query", "path"]},
            "target": {"type": "string", "maxLength": 120},
            "budget": {"type": "integer", "minimum": 256, "maximum": 6000},
            "expectedRevision": {"type": "string", "maxLength": 40},
        },
        "required": ["text"],
        "additionalProperties": False,
    },
}


DELEGATE_TOOL = {
    "name": "aaos_delegate",
    "description": ("AAOS-ROUTE-1 delegation to COLA_TAREAS. delegate: validate and register the task locally and "
                    "return the exact Composio transport (check id absent, append row, then call sent). sent: confirm "
                    "the appended range. receipt: store the COLA_TAREAS row read by id. status: latest local receipt. "
                    "This tool only writes local files; the Sheets write goes through the authorized Composio app."),
    "annotations": {"readOnlyHint": False, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    "inputSchema": {
        "type": "object",
        "properties": {
            "action": {"type": "string", "enum": ["delegate", "sent", "receipt", "status"]},
            "text": {"type": "string", "maxLength": 600},
            "objective": {"type": "string", "maxLength": 600},
            "criterion": {"type": "string", "maxLength": 400},
            "taskId": {"type": "string", "maxLength": 40},
            "range": {"type": "string", "maxLength": 40},
            "row": {"type": "array", "items": {"type": "string", "maxLength": 4000}, "minItems": 10, "maxItems": 12},
        },
        "required": ["action"],
        "additionalProperties": False,
    },
}


def call_delegate(arguments):
    action = arguments.get("action")
    if action == "receipt":
        row = arguments.get("row")
        if not isinstance(row, list) or not all(isinstance(cell, str) for cell in row):
            raise ValueError("row debe ser la fila A:L como lista de textos")
        return record_receipt(row)
    if action in ("status", "sent"):
        identifier = arguments.get("taskId")
        if not isinstance(identifier, str) or not identifier.startswith("AAOS-"):
            raise ValueError("taskId inválido")
        return status(identifier) if action == "status" else mark_sent(identifier, arguments.get("range"))
    if action != "delegate":
        raise ValueError("Acción inválida")
    values = [arguments.get(key) for key in ("text", "objective", "criterion")]
    if not all(isinstance(value, str) and value.strip() for value in values):
        raise ValueError("text, objective y criterion son obligatorios")
    return delegate(values[0], values[1], "OpenClaw", values[2])


def call(arguments):
    text = arguments.get("text")
    mode = arguments.get("mode", "route")
    target = arguments.get("target")
    budget = arguments.get("budget", 2400)
    revision = arguments.get("expectedRevision")
    if not isinstance(text, str) or not text.strip() or len(text) > 600:
        raise ValueError("text fuera de alcance")
    if mode not in ("route", "query", "path") or (mode == "path" and not target):
        raise ValueError("Modo o destino inválido")
    if target is not None and (not isinstance(target, str) or len(target) > 120):
        raise ValueError("target fuera de alcance")
    if type(budget) is not int or not 256 <= budget <= 6000:
        raise ValueError("Presupuesto fuera de alcance")
    if revision is not None and (not isinstance(revision, str) or len(revision) > 40):
        raise ValueError("expectedRevision fuera de alcance")
    return run(Namespace(text=text, mode=mode, to=target, budget=budget, memory=current_memory(),
                         expected=revision, limit=8, depth=3 if mode == "path" else 2))


def handle(rpc):
    method = rpc.get("method")
    params = rpc.get("params", {})
    if method == "initialize":
        requested = params.get("protocolVersion")
        supported = ("2024-11-05", "2025-03-26", "2025-06-18", "2025-11-25")
        return {"protocolVersion": requested if requested in supported else supported[0],
                "capabilities": {"tools": {"listChanged": False}}, "serverInfo": {"name": "AAOS", "version": "1.0"}}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": [TOOL, DELEGATE_TOOL]}
    if method == "tools/call" and params.get("name") == TOOL["name"]:
        try:
            result = call(params.get("arguments", {}))
            return {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False)}],
                    "isError": bool(result["error_recuperacion"])}
        except (TypeError, AttributeError, ValueError) as error:
            return {"content": [{"type": "text", "text": str(error)}], "isError": True}
    if method == "tools/call" and params.get("name") == DELEGATE_TOOL["name"]:
        try:
            result = call_delegate(params.get("arguments", {}))
            return {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False)}], "isError": False}
        except (TypeError, AttributeError, ValueError, KeyError) as error:
            return {"content": [{"type": "text", "text": str(error)}], "isError": True}
    raise LookupError("Método desconocido")


if __name__ == "__main__":
    for raw in sys.stdin.buffer:
        request_id = None
        try:
            rpc = json.loads(raw)
            if "id" not in rpc:
                continue
            request_id = rpc["id"]
            response = {"result": handle(rpc)}
        except LookupError:
            response = {"error": {"code": -32601, "message": "Method not found"}}
        except (ValueError, TypeError, AttributeError, KeyError):
            response = {"error": {"code": -32600, "message": "Invalid request"}}
        print(json.dumps({"jsonrpc": "2.0", "id": request_id, **response}), flush=True)
