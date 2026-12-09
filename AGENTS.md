# Local knowledge graph

- Use the project Graphify skill for technical graph queries. In Codex, invoke it with `$graphify`.
- Query the sanitized graph in `graphify-out/` and verify consequential findings against source.
- For building or updating this project, use `tools/build_graphify.py` with the isolated Graphify executable and a dedicated scratch directory outside the repository.
- Keep builds code-only and local. The source snapshot is restricted to tracked Apps Script and test files, with private identifiers masked. Original `.gs` files are represented as `.gs.js` in graph paths.
- Keep semantic extraction, automatic hooks, watchers and remote publication disabled for this corpus.

## Cierre de fase

- Lee CHECKPOINT_IMPLEMENTACION.md de la raíz al retomar el sistema. Es la fuente canónica local del relevo.
- Antes de informar el cierre de cada fase, incluso si termina bloqueada, actualiza y guarda el estado vigente: fecha, objetivo, revisiones, última tarea, pruebas, evidencias, bloqueos y siguiente acción exacta. Añade el detalle al historial sin sustituir entradas anteriores.
- Versiona el checkpoint cuando corresponda al trabajo local autorizado. Actualiza también CHECKPOINT_IMPLEMENTACION.md en el directorio outputs de la conversación que solicitó el entregable y compara SHA-256 de ambos archivos antes de entregar el enlace. Si falta acceso a una ubicación, registra cuál y conserva el archivo que sí se pudo guardar.
- Registra referencias privadas solo en el repositorio y entregables locales autorizados. No publiques esta bitácora sin autorización específica.
