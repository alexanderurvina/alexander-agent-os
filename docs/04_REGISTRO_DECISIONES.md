# Registro de Decisiones de Arquitectura (ADR) — Alexander Agent OS

| ID | Fecha | Decisión | Alternativa descartada | Justificación técnica |
| --- | --- | --- | --- | --- |
| **ADR-001** | 2026-12-09 | Arquitectura Híbrida E (Apps Script + Sheets + Buzones + Cowork Cloud + Antigravity secundario) | n8n/Docker/Ollama locales; CLIs en cron continuo | RAM local limitada (7.84 GB total / 1.29 GB libre); ToS de Claude Code; necesidad de operar con PC apagada sin costo extra. |
| **ADR-002** | 2026-12-09 | Conservar `SEGUIMIENTO_COMERCIAL`, `PLAN_ESTUDIO` y `REGISTRO_APRENDIZAJE` | Crear `PIPELINE_FREELANCE` y `PLAN_APRENDIZAJE` | Evitar duplicar fuentes de verdad existentes en `TRANSICIÓN PROFESIONAL` (verificado directamente en Drive). |
| **ADR-003** | 2026-12-09 | Política autoritativa en `ScriptProperties` + aprobación vía Web App `Only myself` (C02) | Tabla editable de permisos/aprobaciones en Sheets; Web App `Anyone` | `protectedRanges` en Sheets no bloquea al `owner` compartido por los conectores OAuth; `doPost` público no lee headers HTTP. |
| **ADR-004** | 2026-12-09 | Cadena hash SHA-256 en `REGISTRO_EJECUCIONES` con cabeza en `ScriptProperties` (C02) | Declarar la hoja como "inmutable" | Honestidad arquitectónica: detecta alteraciones (`tamper-evident`) aunque todos los conectores compartan `owner`. |
| **ADR-005** | 2026-12-09 | Estado `RECONCILING` previo a reintento tras expiración de lease (C05) | Reintento ciego directo; prometer "exactly-once" absoluto | Drive/Sheets/Docs no soportan transacciones ACID multiarchivo; se verifica destino antes de reintentar. |
| **ADR-006** | 2026-12-09 | No hacer polling frecuente con `gdrive` CLI en automatizaciones | Polling desde scripts locales con `gdrive` | Verificado error `403 RATE_LIMIT_EXCEEDED` sobre proyecto GCP compartido `1071006060591`; Apps Script usa cuota del proyecto propio. |
