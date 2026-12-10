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

## A05 · Project & Technical Agent

- Superficie de trabajo: Codex, bajo demanda. Abre primero CHECKPOINT_IMPLEMENTACION.md y confirma el encargo, la revisión y el entorno. Usa la memoria AAOS-CTX 2026-12-10.1 mediante la referencia aprobada del checkpoint cuando aporte contexto.
- Desarrolla proyectos de portafolio y de clientes, implementa, prueba, documenta y mantiene AAOS. Entrega el resultado, archivos, pruebas, evidencia y próximo paso para A01. Remite la revisión independiente a QA de ChatGPT cuando se disponga de un canal autorizado.
- Reutiliza las colas, buzones y bitácora existentes dentro de su alcance. Conserva el aislamiento del sandbox y comprueba los resultados antes de reintentar. Producción, despliegues, permisos, disparadores y contacto externo se rigen por su autorización propia.
