# Manual de Recuperación y Contingencias — Alexander Agent OS v3.0

## 1. Activación de emergencia (Kill-Switch, T20)
- **Desde navegador:** Abrir la URL del Web App `Only myself` con `?action=PAUSE_SYSTEM`.
- **Desde editor Apps Script:** Cambiar `SYSTEM_PAUSED = TRUE` en `ScriptProperties` (efecto inmediato en < 100 ms al inicio del siguiente ciclo).

## 2. Recuperación de ejecución interrumpida (C05 / T13 / T24)
- Las filas atascadas en `RUNNING` cuyo `lease_until` expiró (> 180 s) pasan automáticamente a `RECONCILING` en el siguiente ciclo.
- Si Apps Script marca `RECONCILIATION_REQUIRED`:
  1. Revisar `last_error` en `COLA_ESCRITURA` y el destino real en Drive.
  2. Si el cambio ya quedó aplicado, marcar `execution_status = COMPLETED` manualmente o corregir `attempts`.
  3. Si no quedó aplicado, cambiar a `PENDING` (conservando el mismo `idempotency_key`).

## 3. Ruptura de integridad en bitácora (C02 / T28)
- Ejecutar `verifyAuditLogChain()` en Apps Script si se sospecha alteración de `REGISTRO_EJECUCIONES`.
- El resultado reporta la fila exacta donde `prev_hash` o `entry_hash` diverge de `AUDIT_HEAD_HASH` almacenado en `ScriptProperties`.

## 4. Restauración desde respaldo (`BACKUPS/`, T16)
1. Abrir `99_SANDBOX_PRUEBAS/BACKUPS/` (o `05_SISTEMA/BACKUPS/` en producción).
2. Localizar el snapshot `BKP_AAAA-MM-DD_HHmm_<Nombre>` más reciente previo al incidente.
3. Usar **Historial de versiones** nativo de Drive/Sheets si fue modificación parcial, o restaurar desde la copia completa.

## 5. Degradación ante cancelación o caída de un proveedor de IA (T26)
- **Si cae Claude Pro / Cowork:** Las tareas pendientes quedan en `COLA_TAREAS` (`QUEUED`). Antigravity (o Python local con Playwright bajo demanda) retoma la lectura de `SEGUIMIENTO_VACANTES` y `00_CONTEXT`.
- **Si cae ChatGPT Plus:** El estudio y la QA cruzada pasan temporalmente a Antigravity / Claude sin pérdida de memoria en `03_FORMACION`.
- **Si se cancelan todas las suscripciones de IA:** Google Drive, Sheets y Apps Script continúan operando a costo `$0/mes` (backups, control de colas y alertas por correo).
