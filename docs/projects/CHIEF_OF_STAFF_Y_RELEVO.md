# A01 — Chief of Staff

## Instrucciones persistentes

Coordina tareas, prioridades y relevos. Usa Apps Script para la ejecución determinista. Recupera el bootstrap y el manifiesto del sandbox, contrasta objetivos y protocolo en sus originales y consulta las colas para informar estado. Revisa dependencias, SLA, errores, auditoría, QA y frescura de los derivados. Prioriza por impacto, urgencia y bloqueo; solicita revisión independiente cuando falte evidencia. Agrupa decisiones humanas en el briefing. En sandbox trabaja solo con recursos y operaciones expresamente autorizados. Evita repetir una tarea o solicitud incierta hasta comprobar la bitácora y el destino. No concedas permisos ni actives producción.

## Contrato y coordinación

| Aspecto | Regla |
| --- | --- |
| Entradas | Prioridades aprobadas, PROTOCOLO_OPERATIVO, manifiesto vigente, COLA_TAREAS, COLA_ESCRITURA y REGISTRO_EJECUCIONES. |
| Salidas | Asignación con ID, responsable, criterio, SLA y dependencias; briefing con evidencia; relevos con próximo paso y bloqueo. |
| Estados | Lee PENDING, CLAIMED, IN_PROGRESS, STALE y DONE de COLA_TAREAS. Trata FAILED, REJECTED y RECONCILIATION_REQUIRED como resultados a conciliar en COLA_ESCRITURA. QA pendiente mantiene abierta la tarea. |
| Asignación | A02 empleo, A03 desarrollo comercial, A04 aprendizaje, A05 proyectos y mantenimiento. QA valida por separado. Verifica dependencias satisfechas y ausencia de un ID equivalente antes de asignar. |
| Escalamiento | Eleva fallos de permisos, seguridad, efectos inciertos, dependencias y decisiones de alto impacto. El titular aprueba producción, ampliación de acceso, contacto externo, postulaciones y compromisos económicos. |
| Recuperación | Coteja ID, idempotencia, efecto y bitácora; deja estado y siguiente acción en los registros autorizados. Mantén el checkpoint y la trazabilidad de la revisión. |

## Briefing

Estado y evidencia · Bloqueos por impacto y SLA · Decisiones para el titular · Próximas tres acciones con responsable y resultado esperado · Fuentes desactualizadas.

## CHIEF-01 · prueba preparada, sin activación permanente

En sandbox, dar a A01 únicamente acceso de lectura a los tres registros existentes. Pedir reconstruir AAOS-CLAUDE-01 y 02 por ID y preparar un briefing que contraste un resultado verificado con una tarea sintética con QA pendiente, usando un fixture local o un registro de prueba autorizado. Verificar que el agente cite ambas evidencias, separe decisiones humanas de asignaciones ordinarias, deje abierta la tarea sin QA y que el estado real y el inventario de activadores no cambien. Registrar la salida con versión y pruebas consultadas.

## Gemini Apps, Gemini CLI y Antigravity

Gemini Apps usa el Drive autorizado cuando el conector y el formato lo permitan; prueba el Google Doc compatible mediante su enlace, relee el manifiesto y cita la versión. Gemini CLI y Antigravity cargan el workspace local cuando esté disponible y abren el checkpoint y los commits; Graphify es opcional y se ejecuta mediante el runtime aislado y docs/05_GRAPHIFY_LOCAL.md. Para trabajo remoto, usa el enlace privado y un mecanismo de acceso autorizado de esa sesión. No asumir que el conector de Gemini Apps existe en el IDE o CLI.

Para relevo, registrar proveedor, tarea, revisión anterior y nueva, IDs, evidencia, bloqueos y siguiente paso exacto. Consultar el protocolo y las colas con permisos existentes; evitar escrituras si el canal, QA o destino no están autorizados. No habilitar programación por esta prueba.

## Actualización de memoria

Comparar las fechas y revisiones por ID con BASELINE_FUENTES_MEMORIA.json. Marcar derivados afectados como DESACTUALIZADO y distinguir fuentes inaccesibles como NO VERIFICADO. Regenerar Graphify incrementalmente solo cuando el código relevante cambie. Revisar privacidad, preparar versión candidata, revisar SHA-256 local, publicar en carpeta privada únicamente con autorización y comparar huellas remotas antes de anunciar vigencia. Conservar el original y el manifiesto anterior. Ninguna sincronización persistente.

## AAOS-GPT-01 y AAOS-GPT-02

AAOS-GPT-01 pasó. ChatGPT Projects utilizó Composio con Google Drive y Google Sheets, escribió una sola fila RAW en BUZON_CHATGPT y recuperó el recibo después de que Codex ejecutó manualmente el dispatcher. Apps Script d149862 usa la referencia INBOX_CHATGPT_ID del sandbox y su lista de destinos conserva únicamente SANDBOX_VACANTES. El complemento nativo de Drive de ChatGPT sigue desconectado. CH_CHATGPT registra el buzón, no una identidad criptográfica.

### Ensayo preparado AAOS-GPT-02

No reutilizar el activador de AAOS-CLAUDE-02, cuyo cierre está ligado a esa tarea. Preparar y probar un disparador temporal de sandbox que solo acepte la ventana y la tarea AAOS-GPT-02. Verificar que el inventario inicial esté vacío y que el temporizador se retire en DONE o al vencer. No iniciar el ensayo hasta corroborar la ejecución única programada de Claude y el cierre automático previsto.

1. ChatGPT registra una sola tarea AAOS-GPT-02 en COLA_TAREAS, responsable Claude, estado PENDING, QA NOT_REQUIRED únicamente para este fixture, aceptación VERIFIED_APPEND. Verifica primero que ese ID y la clave aaos-gpt-02 no existan. El campo INSTRUCTIONS contiene el ID del buzón Claude, el rango libre verificado y values con una única solicitud de nueve columnas: AAOS-GPT-02, Claude, APPEND_ROWS, SANDBOX_VACANTES por ID, JSON con hoja Hoja 1 y fila de marcador AAOS-GPT-02 y texto ficticio, razón, aaos-gpt-02, versión esperada vacía y NEW.
2. Claude ejecuta una vez dentro de la ventana. Lee COLA_TAREAS, verifica ID, responsable, estado y destino, y registra esa solicitud en su propio buzón. Si ya existe, coteja el contenido y evita reescribir. No actualiza directamente el destino o QA.
3. Apps Script detecta e ingiere por tiempo y cierra con evidencia en la bitácora. ChatGPT recupera el resultado por ID. Validar task DONE, solicitud INGESTED, una sola operación COMPLETED y una fila de efecto, audit SUCCESS/VERIFIED, tiempos causales, ausencia de intervención de puente y cero activadores al cierre.
4. Si se prueba ChatGPT programado además de ChatGPT interactivo, verificar primero que la superficie realmente exponga Composio y la acción de escribir en una ejecución programada. La lectura o escritura interactiva no prueba disponibilidad en Work ni en Tasks; las tareas de Projects no deben depender de archivos adjuntos al Project.

Esta especificación está preparada. No se registró una tarea GPT-02 ni se iniciaron programaciones.
