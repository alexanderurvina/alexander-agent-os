"""Read-only graph retrieval and routing for AAOS. No connector calls or writes."""
import argparse
from collections import defaultdict, deque
import hashlib
import json
from pathlib import Path
import re
import time
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
MEMROOT = Path.home() / "Documents/Codex/Alexander-Agent-OS/memoria-contextual"
BASE_REVISION = "2026-12-10.1"
POLICY = ROOT / "tools/aaos_capabilities.json"


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def current_memory(root=MEMROOT):
    """Revisión vigente según VIGENTE.json; sin puntero, la revisión base aprobada."""
    pointer = root / "VIGENTE.json"
    return root / (load(pointer)["revision"] if pointer.exists() else BASE_REVISION)


DEFAULT = current_memory()


def normalize(value):
    value = unicodedata.normalize("NFD", value.casefold())
    return " ".join(re.findall(r"[a-z0-9]+", "".join(c for c in value if not unicodedata.combining(c))))


class Graph:
    def __init__(self, directory):
        manifest = load(directory / "MANIFEST.json")
        graph_path = directory / "graph.json"
        for name in ("graph.json", "AFIRMACIONES.json"):
            digest = hashlib.sha256((directory / name).read_bytes()).hexdigest().upper()
            if manifest["archivos"][name].upper() != digest:
                raise ValueError(f"Huella no coincide: {name}")
        graph, facts = load(graph_path), load(directory / "AFIRMACIONES.json")
        if facts["revision"] != manifest["revision"]:
            raise ValueError("Revisiones incompatibles")
        self.version = manifest["revision"]
        self.labels = {node["id"]: node["label"] for node in graph["nodes"]}
        evidence = {
            (record["entidades"][0], record["relacion"], record["entidades"][1]): record
            for record in facts["afirmaciones"]
        }
        self.aliases = defaultdict(set)
        for item in facts["alias"]:
            self.aliases[normalize(item["alias"])].add(item["entidad"])
        self.edges = defaultdict(list)
        self.cases = defaultdict(list)
        for edge in graph["links"]:
            start, end = edge["source"], edge["target"]
            relation = edge["relation"]
            fact = evidence.get((self.labels[start], relation, self.labels[end]), {})
            result = {
                "origen": self.labels[start], "relacion": relation, "destino": self.labels[end],
                "fuente": edge.get("source_file"), "nota": edge.get("note"),
                "vigencia": fact.get("vigencia"), "evidencia": fact.get("evidencia"),
                "tipo": fact.get("tipo"), "contradiccion": fact.get("contradiccion"),
            }
            self.edges[start].append((end, result))
            self.edges[end].append((start, result))
            if result["contradiccion"]:
                self.cases[result["contradiccion"]].append(result)

    def find(self, query):
        phrase = f" {normalize(query)} "
        exact = normalize(query)
        candidates = []
        for node, label in self.labels.items():
            term = normalize(label)
            direct = term and f" {term} " in phrase
            alias = any(label in entities and f" {name} " in phrase for name, entities in self.aliases.items())
            if direct or alias:
                candidates.append((0 if term == exact else 1 if direct else 2, -len(term), node))
        if not candidates:
            terms = {word.rstrip("s") for word in exact.split() if len(word) >= 5}
            for node, links in self.edges.items():
                score = max((
                    len(terms & {word.rstrip("s") for word in normalize(edge.get("nota") or "").split()})
                    for _, edge in links
                ), default=0)
                if score:
                    candidates.append((3, -score, node))
        return [row[2] for row in sorted(candidates)][:8]

    def subgraph(self, seeds, depth):
        queue = deque((node, 0) for node in seeds)
        seen, evidence, visited = set(), [], set(seeds)
        while queue:
            node, level = queue.popleft()
            if level >= depth:
                continue
            incident = sorted(self.edges[node], key=lambda pair: (not pair[1]["contradiccion"], not pair[1]["fuente"]))
            for other, edge in incident:
                group = self.cases.get(edge["contradiccion"], [edge])
                key = edge["contradiccion"] or (edge["origen"], edge["relacion"], edge["destino"])
                if key not in seen:
                    seen.add(key)
                    evidence.append(group)
                if other not in visited:
                    visited.add(other)
                    queue.append((other, level + 1))
        return evidence

    def path(self, left, right, depth):
        starts, goals = self.find(left), set(self.find(right))
        queue = deque((node, []) for node in starts)
        seen = set(starts)
        while queue:
            node, path = queue.popleft()
            if node in goals:
                return path
            if len(path) < depth:
                for other, edge in self.edges[node]:
                    if other not in seen:
                        seen.add(other)
                        queue.append((other, [*path, edge]))
        return []


def bounded(groups, budget, limit):
    selected, used = [], 0
    for group in groups:
        size = len(json.dumps(group, ensure_ascii=False))
        if used + size <= budget and len(selected) + len(group) <= limit:
            selected.extend(group)
            used += size
    return selected, used


def classify(query, policy):
    normalized = normalize(query)
    for name, rule in policy["intenciones"].items():
        if any(f" {normalize(term)} " in f" {normalized} " for term in rule["indicadores"]):
            return name, rule
    return "CONSULTA_SIMPLE", policy["intenciones"]["CONSULTA_SIMPLE"]


def run(args):
    start = time.perf_counter()
    policy = load(POLICY)
    intent, rule = classify(args.text, policy) if args.mode == "route" else (
        "CONSULTA_CONTEXTUAL", policy["intenciones"]["CONSULTA_CONTEXTUAL"],
    )
    terms = normalize(args.text)
    needs_context = rule["contexto"] and (
        intent not in ("APRENDIZAJE", "OPERACION") or any(
            f" {marker} " in f" {terms} " for marker in ("mis", "mi", "alexander", "tectra", "aaos")
        )
    )
    graph = None
    evidence, entities, chars = [], [], 0
    failure = None
    if needs_context:
        try:
            graph = Graph(args.memory)
            if args.expected and graph.version != args.expected:
                raise ValueError(f"Revisión desactualizada: {graph.version}")
            seeds = graph.find(args.text)
            if not seeds and intent in ("APRENDIZAJE", "DECISION"):
                seeds = graph.find("Analítica comercial")
            entities = [graph.labels[node] for node in seeds]
            groups = [graph.path(args.text, args.to, args.depth)] if args.mode == "path" else graph.subgraph(seeds, args.depth)
            evidence, chars = bounded([group for group in groups if group], args.budget, args.limit)
        except (OSError, ValueError, KeyError) as error:
            failure = str(error)
    agent = policy["capacidad_agente"][rule["capacidad"]]
    # Evidence may refine a contextual technical question, but never a write permission.
    if intent == "CONSULTA_CONTEXTUAL" and evidence and not any(row["tipo"] for row in evidence):
        agent = "A05"
    if intent == "OPERACION":
        explicit_agents = {
            candidate.upper() for candidate in re.findall(r"\ba0[1-5]\b", terms)
        }
        # "A01, asigna a A04 ..." nombra coordinador y destinatario: prevalece el destinatario explícito.
        target = re.search(r"\b(?:asigna|delega|encarga)\w*\s+(?:a|al)\s+(a0[1-5]|qa)\b", terms)
        if target:
            agent = target.group(1).upper()
        elif len(explicit_agents) == 1:
            agent = next(iter(explicit_agents))
        elif len(explicit_agents) > 1:
            failure = failure or "Varios responsables explícitos; confirmar el destinatario."
    capability = rule["capacidad"]
    tools = list(policy["agentes"][agent]["herramientas"])
    capability_edges = [
        ["INTENCION_REQUIERE_CAPACIDAD", intent, capability],
        ["AGENTE_POSEE_CAPACIDAD", agent, capability],
        *[["AGENTE_UTILIZA_HERRAMIENTA", agent, tool] for tool in tools],
        *[["AGENTE_PRODUCE_ENTREGABLE", agent, item] for item in policy["agentes"][agent]["entregables"]],
    ]
    if rule["aprobacion"]:
        capability_edges.append(["OPERACION_REQUIERE_APROBACION", intent, "titular"])
    result = {
        "intencion": intent, "necesita_contexto": needs_context, "entidades": entities,
        "version_grafo": graph.version if graph else None, "evidencias": evidence,
        "revision_capacidades": policy["revision"], "capacidad": capability, "relaciones_capacidad": capability_edges,
        "agente": agent, "herramientas_propuestas": tools,
        "accion_propuesta": rule["accion"], "proponer_tarea": rule["delegable"],
        "requiere_aprobacion": rule["aprobacion"], "ejecucion": "SOLO_PROPUESTA",
        "alternativa": "Consultar el original autorizado o informar la falta de evidencia; no ampliar permisos.",
        "error_recuperacion": failure, "caracteres_evidencia": chars,
        "ms_locales": round((time.perf_counter() - start) * 1000, 2), "llamadas_externas": 0,
    }
    return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("mode", choices=("route", "query", "path"))
    cli.add_argument("text")
    cli.add_argument("--to")
    cli.add_argument("--memory", type=Path, default=DEFAULT)
    cli.add_argument("--expected")
    cli.add_argument("--budget", type=int, default=3000)
    cli.add_argument("--limit", type=int, default=8)
    cli.add_argument("--depth", type=int, default=2)
    args = cli.parse_args()
    if not 256 <= args.budget <= 10000 or not 1 <= args.limit <= 25 or not 1 <= args.depth <= 8:
        cli.error("Presupuesto, límite o profundidad fuera de rango.")
    if args.mode == "path" and not args.to:
        cli.error("path requiere --to")
    result = run(args)
    print(json.dumps(result, ensure_ascii=True, indent=2))
    return 2 if result["error_recuperacion"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
