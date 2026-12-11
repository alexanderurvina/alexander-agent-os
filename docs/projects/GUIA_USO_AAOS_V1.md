# Alexander Agent OS V1.0 · guía de uso

**Estudia o crea en ChatGPT.** En Dirección y Creación escribe «APRENDER / A04: …» para preparar una sesión con práctica y retroalimentación. Usa «CREAR: …» para desarrollar un proyecto y «QA / REVISAR: …» para contrastar un entregable con su evidencia. A05 se invoca en Codex para cambios en repositorios, pruebas y mantenimiento. [Dirección y Creación](https://chatgpt.com/g/g-p-6b19d389523081919437da7291ad512f/project)

**Solicita y consulta en Claude.** En Operaciones escribe «A01: coordina …», «A02: carrera …» o «A03: negocio …». Para el resumen, pide «A01: briefing» e indica el período. Abre las conversaciones del Project para consultar resultados y evidencia. El briefing agrupa acciones, bloqueos y decisiones para ti. [Operaciones](https://claude.ai/project/01a25ce2-0a8b-7525-92cd-fb8a26b1efa6)

**Delega con una instrucción.** Ejemplo: «A01, asigna a A04 una sesión sobre márgenes. Usa mi plan vigente y entrega un ejercicio con solución». Cada relevo lleva objetivo, responsable, fuentes, criterio de aceptación, destino, estado y siguiente paso. Los agentes reutilizan la cola cuando existe un canal autorizado. Hoy puedes iniciar el trabajo directamente en el Project responsable. El relevo por Apps Script está habilitado únicamente dentro del sandbox autorizado.

**Decide en el briefing.** Aprueba por escrito la operación, el destino y el alcance concretos. Las postulaciones, contactos, escrituras productivas y cambios de permisos requieren autorización específica. La memoria compartida está disponible en el extracto privado. [Memoria y arranque](https://docs.google.com/document/d/1PTsnvDyEAoVv53u6oe4k9-YMnckxehP4tw7qkWb7Mns/edit)

**Pausa.** En un chat en curso usa **Detener** y deja asentado el alcance de la pausa en Operaciones. Si se autorizan horarios, desactiva sus interruptores en **Claude → Programadas** y verifica que no figuren futuras ejecuciones. Si hay un ciclo de Apps Script autorizado, el operador usa el control existente `SYSTEM_PAUSED=TRUE` y revisa ejecuciones y activadores. Para tareas ya iniciadas, revisa bitácora y efectos antes de reintentar. V1.0 arranca bajo demanda y la programación productiva está pendiente.

**OpenClaw en este PC.** Desde la raíz del repositorio ejecuta `powershell -ExecutionPolicy Bypass -File tools\openclaw\aaos-openclaw.ps1 start`. El agente tarda de 2 a 5 min en quedar listo. Después abre la conversación con `... aaos-openclaw.ps1 tui` o la interfaz web local con `... aaos-openclaw.ps1 dashboard`.
- Para usar aaos-graph, escribe «Consulta contextual AAOS: …».
- Para delegar, escribe «A01, asigna a A0X …». OpenClaw registra la tarea en COLA_TAREAS por Composio y consulta el resultado con aaos_delegate status.
- Pausa: `... aaos-openclaw.ps1 stop`.
- El Gateway solo escucha en 127.0.0.1. Con el PC apagado o el Gateway detenido, OpenClaw no responde. ChatGPT, Claude y las tareas en la nube siguen disponibles.

**Consulta de grafo.** En Codex, pide «consulta el grafo AAOS sobre …» o ejecuta python tools/aaos_graph.py query "Tectra". Los Projects usan la política común y el extracto aprobado. El índice dinámico remoto está pendiente de publicación autorizada.
