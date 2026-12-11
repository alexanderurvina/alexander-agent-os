# Alexander Agent OS

> **Estado: V1.0 operativa (10 dic 2026).** Guía de uso: [`docs/projects/GUIA_USO_AAOS_V1.md`](docs/projects/GUIA_USO_AAOS_V1.md) · Proceso creativo: [`docs/PROCESO_CREATIVO.md`](docs/PROCESO_CREATIVO.md) · Bitácora técnica: [`CHECKPOINT_IMPLEMENTACION.md`](CHECKPOINT_IMPLEMENTACION.md)

Infraestructura personal de automatización y orquestación multiagente orientada a minimizar carga operativa/administrativa y maximizar tiempo de estudio, portafolio y desarrollo de soluciones para clientes.

## Estado actual
- **Fase activa:** Fase 0–2 (Preparación, Conectividad y Prueba Mínima de Orquestación en entorno aislado `99_SANDBOX_PRUEBAS`).
- **Producción:** Carpeta `TRANSICIÓN PROFESIONAL` preservada sin modificaciones durante validación en sandbox.

## Estructura del repositorio
- `docs/` — Arquitectura v3.0, matriz de capacidades, manual de recuperación, decisiones y bitácora de pruebas.
- `apps_script/` — Código fuente del núcleo determinista y brazo ejecutor (`Code.gs`, `Executor.gs`, `Security.gs`, `Reconcile.gs`, `ApprovalWebApp.gs`, `Backup.gs`, `appsscript.json`).
- `schemas/` — Esquemas JSON cerrados para operaciones permitidas en `COLA_ESCRITURA` y `COLA_TAREAS`.
- `tests/` — Suite de validación determinista en Python (`pytest`/`unittest`) y casos T01–T30 + 8 vectores de inyección.
- `python_tools/` — Utilidades locales ligeras (orquestación secundaria, verificación de salud y utilidades de mantenimiento).

## Principios de seguridad
- Sin credenciales ni tokens en el repositorio o en Google Drive.
- Configuración dura y aprobaciones humanas almacenadas en `PropertiesService.getScriptProperties()` + Web App `Only myself`.
- Reconciliación obligatoria (`RECONCILING`) antes de cualquier reintento tras fallo o expiración de lease.
