# Local knowledge graph

- Use the project Graphify skill for technical graph queries. In Codex, invoke it with `$graphify`.
- Query the sanitized graph in `graphify-out/` and verify consequential findings against source.
- For building or updating this project, use `tools/build_graphify.py` with the isolated Graphify executable and a dedicated scratch directory outside the repository.
- Keep builds code-only and local. The source snapshot is restricted to tracked Apps Script and test files, with private identifiers masked. Original `.gs` files are represented as `.gs.js` in graph paths.
- Keep semantic extraction, automatic hooks, watchers and remote publication disabled for this corpus.
