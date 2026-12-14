# Manual de Instalación — Apps Script Standalone (Fase 1–3)

> Manual histórico/técnico del núcleo aislado. El piloto Oficina Ejecutiva del 14 dic no requiere reinstalar, desplegar o activar Apps Script ni habilitar producción. Sigue vigente la aprobación separada y el alcance sandbox. Ver [contrato actual](projects/OFICINA_EJECUTIVA_AAOS.md).

Este documento describe los pasos exactos (aprox. 10 minutos humanos) para desplegar el núcleo determinista en Google Apps Script sin instalar servidores locales.

## Paso 1: Crear el proyecto Standalone
1. Abrir https://script.google.com con la cuenta `alexanderurvinacolin@gmail.com`.
2. Clic en **Nuevo proyecto** y nombrarlo `Alexander_Agent_OS_Sandbox` (en Fase 1–4) o `Alexander_Agent_OS_Prod` (en Fase 6, tras autorización).
3. En **Configuración del proyecto** (ícono de engrane), marcar **Mostrar el archivo de manifiesto "appsscript.json" en el editor**.

## Paso 2: Cargar el código fuente
Copiar el contenido de los archivos de `apps_script/` de este repositorio:
- `appsscript.json`
- `Security.gs`
- `Reconcile.gs`
- `Executor.gs`
- `ApprovalWebApp.gs`
- `Backup.gs`
- `Code.gs`

## Paso 3: Configurar `ScriptProperties` (Plano Protegido C02)
En **Configuración del proyecto → Propiedades de la secuencia de comandos**, agregar:
- `OS_ORQUESTACION_ID`: ID de `SANDBOX_OS_ORQUESTACION` (en sandbox)
- `BACKUP_FOLDER_ID`: ID de `99_SANDBOX_PRUEBAS/BACKUPS`
- `BACKUP_SOURCE_IDS`: JSON array con IDs a respaldar, p. ej. `["18UEYcEDoJOtEQ69MgzHIJeTys4G9zMZvP4Ey3e_cYPM"]`
- `ALLOWED_FOLDER_IDS`: JSON array con IDs de `99_SANDBOX_PRUEBAS`, `IN`, `OUT`, `BACKUPS`
- `ALLOWED_TARGET_IDS`: JSON array con IDs de archivos dummy permitidos en sandbox
- `PROTECTED_DOC_IDS`: `[]` (en sandbox; en producción incluirá `PROTOCOLO_OPERATIVO`, `OBJETIVOS_Y_CRITERIOS`)
- `INBOX_CLAUDE_ID`: ID de `BUZON_CLAUDE` (creado por Claude en Fase 1)
- `SYSTEM_PAUSED`: `FALSE`

## Paso 4: Desplegar la Consola de Aprobación (`Only myself`)
1. Clic en **Implementar → Nueva implementación → Tipo: Aplicación web**.
2. Descripción: `Consola de Aprobacion Only Myself`.
3. **Ejecutar como:** `Yo (alexanderurvinacolin@gmail.com)`.
4. **Quién tiene acceso:** `Solo yo` (**CRÍTICO**: nunca usar `Cualquier usuario` ni `Cualquier usuario con cuenta de Google`).
5. Autorizar los permisos OAuth solicitados por Google la primera vez.

## Paso 5: Preparar el ensayo programado en sandbox
Solo después de la autorización específica para la prueba programada y de una prueba manual con la revisión candidata:

1. En el menú izquierdo → **Activadores** → **+ Añadir activador**:
   - Función: `runDispatcherCycle`
   - Origen del evento: `Según tiempo` → `Temporizador por minutos` → `Cada 10 minutos`.
2. Opcional para respaldos (`Fase 3`):
   - Función: `runScheduledBackup` → `Temporizador por días` → `Entre 02:00 y 03:00`.

### Ensayo AAOS-CLAUDE-02

- Desplegar la revisión candidata en el proyecto sandbox existente, conservar su allowlist y la propiedad INBOX_CLAUDE_ID. Confirmar que no hay disparadores y ejecutar la nueva revisión manualmente con el buzón vacío de solicitudes NEW. Probar SYSTEM_PAUSED=TRUE con un caso ficticio antes de restaurar FALSE.
- Configurar, una vez autorizado, una ejecución programada en Claude que lea COLA_TAREAS, seleccione solo AAOS-CLAUDE-02 cuando esté PENDING y siga INSTRUCTIONS. Debe comparar la fila de Solicitudes por REQUEST_ID y clave antes de escribir. Si ya coincide, conservarla. Si difiere, registrar el conflicto y dejar la tarea abierta. No debe escribir en el destino ni alterar QA_STATUS.
- El disparador temporal autorizado ejecuta runDispatcherCycle bajo el bloqueo del script. La fila de buzón debe pasar a INGESTED y la solicitud pasar a COMPLETED con canal CH_CLAUDE. El canal identifica el buzón configurado y queda sujeto a los permisos de Sheets.
- El cierre automático requiere una tarea opt-in con acceptance=VERIFIED_APPEND, los valores exactos de la solicitud en INSTRUCTIONS, bitácora SUCCESS/VERIFIED con cadena válida y QA_STATUS PASSED o NOT_REQUIRED. RESULT conserva el estado, el error o la evidencia para el siguiente agente. Si QA está pendiente o hay ambigüedad, no cambia el estado a DONE.
- Verificar que el marcador AAOS-CLAUDE-02 aparece exactamente una vez en el destino y que el resultado enlaza a su entrada de bitácora. Detener el ensayo tras un resultado verificable y retirar los disparadores de prueba autorizados.
