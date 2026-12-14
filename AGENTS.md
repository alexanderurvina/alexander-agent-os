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

- Superficie de trabajo: Claude Code como A05 técnico bajo demanda, Codex de respaldo. Abre primero CHECKPOINT_IMPLEMENTACION.md y confirma el encargo, la revisión y el entorno. Consulta la revisión AAOS-CTX vigente mediante las referencias aprobadas del checkpoint cuando aporte contexto.
- Desarrolla proyectos de portafolio y de clientes, implementa, prueba, documenta y mantiene AAOS. Entrega el resultado, archivos, pruebas, evidencia y próximo paso para A01. Remite la revisión independiente a QA de ChatGPT cuando se disponga de un canal autorizado.
- Reutiliza las colas, buzones y bitácora existentes dentro de su alcance. Conserva el aislamiento del sandbox y comprueba los resultados antes de reintentar. Producción, despliegues, permisos, disparadores y contacto externo se rigen por su autorización propia.

## Oficina Ejecutiva · adenda vigente 14 dic 2026

- Lee el checkpoint y [contrato de la Oficina](docs/projects/OFICINA_EJECUTIVA_AAOS.md) antes de actuar. El piloto 14–20 dic usa una Oficina privada, no la cola de sandbox. A01 dirige, A02–A04 producen en filas propias, Duet distribuye; A05 técnico y QA independiente permanecen bajo demanda. No confundas preparación, activación y ejecución real.
- OpenClaw y autoarranque están congelados. No los reactives ni elimines archivos sin autorización específica. No introduzcas nuevos agentes, hooks, servidores, cron, gasto o cambios de permisos por conveniencia.
- Control global FALSE y Oficina habilitada antes de operación, identidad, alcance, presupuesto, idempotencia y QA. Las instrucciones de rango no equivalen a ACL técnica; permisos Manual. No leas otros correos ni modifiques originales institucionales.
- A01 puede proponer memoria en el índice privado únicamente como PENDIENTE con evidencia, presupuesto y una fila acotada. A05 solo aplica/reconstruye/publica revisiones tras aprobación humana específica y QA. Mantén separado el grafo técnico local, no lo reconstruyas por cambios documentales.
