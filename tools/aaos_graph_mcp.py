"""AAOS JSON-RPC MCP endpoint, stdio only. Advertises one read-only tool."""
from argparse import Namespace
import json
import sys

from aaos_graph import DEFAULT, run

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
    return run(Namespace(text=text, mode=mode, to=target, budget=budget, memory=DEFAULT,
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
        return {"tools": [TOOL]}
    if method == "tools/call" and params.get("name") == TOOL["name"]:
        try:
            result = call(params.get("arguments", {}))
            return {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False)}],
                    "isError": bool(result["error_recuperacion"])}
        except (TypeError, AttributeError, ValueError) as error:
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
