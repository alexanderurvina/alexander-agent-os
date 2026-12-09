# Manual de Instalación — Apps Script Standalone (Fase 1–3)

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

## Paso 5: Activar disparadores temporales (en Fase 2/3)
1. En el menú izquierdo → **Activadores** → **+ Añadir activador**:
   - Función: `runDispatcherCycle`
   - Origen del evento: `Según tiempo` → `Temporizador por minutos` → `Cada 10 minutos`.
2. Opcional para respaldos (`Fase 3`):
   - Función: `runScheduledBackup` → `Temporizador por días` → `Entre 02:00 y 03:00`.
