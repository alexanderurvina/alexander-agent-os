"""Build Graphify from the repository's sanitized, tracked code."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import time

REPO = Path(__file__).resolve().parents[1]
SOURCE_DIRS = {"apps_script", "sandbox_tools", "tests"}
PRIVATE = re.compile(
    r"(?P<email>[\w.+%-]+@[\w.-]+\.[A-Za-z]{2,})"
    r"|(?P<token>(?:sk-|ya29\.|AIza)[a-zA-Z0-9_.-]{12,})"
    r"|(?P<id>(?<![\w-])[A-Za-z0-9_-]{28,}(?![\w-]))"
)


def source_files():
    names = subprocess.check_output(["git", "-C", str(REPO), "ls-files", "-z"])
    for name in names.decode("utf-8").split("\0"):
        path = PurePosixPath(name)
        if (path.parts and path.parts[0] in SOURCE_DIRS
                and path.suffix in {".gs", ".py", ".js"}):
            yield path


def sanitize(raw):
    return PRIVATE.sub(lambda match: {"email": "REDACTED_EMAIL", "token": "REDACTED_TOKEN",
                                      "id": "REDACTED_IDENTIFIER"}[match.lastgroup], raw)


def snapshot(folder):
    folder.mkdir(parents=True, exist_ok=True)
    manifest = folder / ".snapshot-files.json"
    previous = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else []
    selected = set()
    for relative in source_files():
        source = REPO / relative
        if not source.is_file() or not source.resolve().is_relative_to(REPO):
            continue
        outpath = str(relative) + (".js" if relative.suffix == ".gs" else "")
        selected.add(outpath)
        target = folder / outpath
        target.parent.mkdir(parents=True, exist_ok=True)
        clean = sanitize(source.read_text(encoding="utf-8-sig"))
        if not target.exists() or target.read_text(encoding="utf-8") != clean:
            target.write_text(clean, encoding="utf-8", newline="\n")
    for name in set(previous) - selected:
        target = (folder / name).resolve()
        if not target.is_relative_to(folder):
            raise ValueError("Snapshot entry escapes its directory")
        target.unlink(missing_ok=True)
    manifest.write_text(json.dumps(sorted(selected)), encoding="utf-8")
    (folder / ".graphifyignore").write_text("graphify-out/\n.snapshot-files.json\n", encoding="utf-8")
    return len(selected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("graphify", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--vis-network", type=Path, required=True)
    args = parser.parse_args()
    work = args.work.resolve()
    if work.is_relative_to(REPO) or REPO.is_relative_to(work):
        parser.error("use a dedicated scratch directory outside the repository")
    folder = work / "alexander-ast"
    if folder.is_symlink() or (folder.exists() and folder.resolve() != folder):
        parser.error("snapshot must be a regular directory")
    asset = args.vis_network.read_bytes()
    if hashlib.sha256(asset).hexdigest() != "576bb887733eb01bb52ee75b90ef46d818454de5fddb5b616fb8a298d307ca12":
        parser.error("unexpected vis-network 9.1.6 asset hash")
    count = snapshot(folder)
    start = time.perf_counter()
    command = [str(args.graphify.resolve()), "extract", str(folder), "--code-only",
               "--max-workers", "1"]
    if args.force:
        command.append("--force")
    subprocess.run(command, check=True)
    artifacts = folder / "graphify-out"
    subprocess.run([str(args.graphify.resolve()), "cluster-only", str(folder),
                    "--no-label"], check=True)
    if not (artifacts / "graph.html").is_file():
        subprocess.run([str(args.graphify.resolve()), "export", "html",
                        "--graph", str(artifacts / "graph.json")], check=True, cwd=folder)
    target = REPO / "graphify-out"
    target.mkdir(exist_ok=True)
    viewer = (artifacts / "graph.html").read_text(encoding="utf-8")
    cdn = re.compile(r'<script src="https://unpkg\.com/vis-network@9\.1\.6/standalone/umd/vis-network\.min\.js"[^>]*></script>')
    if len(cdn.findall(viewer)) != 1:
        raise ValueError("Unexpected viewer dependency; review before opening")
    csp = """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:;">"""
    viewer = cdn.sub(lambda _: "<script>" + asset.decode("utf-8").replace("</script", "<\\/script") + "</script>", viewer)
    viewer = viewer.replace("<head>", "<head>\n" + csp, 1)
    (target / "graph.html").write_text(viewer, encoding="utf-8")
    for name in ("graph.json", "GRAPH_REPORT.md"):
        shutil.copyfile(artifacts / name, target / name)
    print(f"{count} files; {time.perf_counter() - start:.3f} seconds")


if __name__ == "__main__":
    main()
