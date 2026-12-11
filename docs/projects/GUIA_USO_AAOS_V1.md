# Alexander Agent OS V1.0 · guía de uso

**Conversa, estudia y crea.** Dónde escribir según lo que necesitas:
- **OpenClaw**, en este PC. Abre el acceso directo «AAOS OpenClaw» del escritorio y elige la opción 7 (TUI) o la 8 (web). Úsalo para preguntas libres, consultas con contexto («Consulta contextual AAOS: …»), código y delegaciones («A01, asigna a A0X …»). El Gateway arranca solo al iniciar sesión y tarda de 2 a 5 minutos en estar listo.
- **ChatGPT**, en [Dirección y Creación](https://chatgpt.com/g/g-p-6b19d389523081919437da7291ad512f/project). Úsalo para «A04: estudiemos …», «CREAR: …» y «QA / REVISAR: …».
- **Claude**, en [Operaciones](https://claude.ai/project/01a25ce2-0a8b-7525-92cd-fb8a26b1efa6). Úsalo para «A01: coordina …», «A02: carrera …» y «A03: negocio …».

No tienes que elegir agente: el enrutador AAOS-ROUTE-1 y el índice de contexto deciden si se responde directo, si se recupera contexto o si se delega.

**Resultados.** Llegan solos, sin que tengas que hacer nada:

| Cuándo | Qué recibes | Dónde lo ves |
| --- | --- | --- |
| L–V 07:00 | A02 Career: vacantes candidatas y seguimientos | Claude → Programadas |
| L/Mi/V 10:00 | A03 Negocio: oportunidades y un borrador de propuesta (sin enviar) | Claude → Programadas |
| L–V 18:00 | A04 Aprendizaje: una sesión de estudio | ChatGPT → Tareas programadas |
| Viernes 17:00 | A01 Revisión semanal: avance, bloqueos y decisiones | Claude → Programadas |
| Cuando delegas | El estado de la tarea | Pregúntale a OpenClaw «estado de AAOS-…», o abre COLA_TAREAS |

Estos procesos corren en la nube aunque el PC esté apagado. Solo OpenClaw necesita el PC encendido.

**Aprueba.** Los agentes no postulan, no contactan a nadie, no gastan, no publican ni cambian permisos. Lo que requiere tu decisión aparece como «Decisiones para Alexander». Respondes por escrito en el Project correspondiente, indicando la operación, el destino y el alcance.

**Pausa.** Tienes tres niveles:
1. **Todo, en un paso:** abre [CONTROL_AAOS](https://docs.google.com/spreadsheets/d/1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M/edit) y pon B2 = `TRUE`. Ningún agente consume tareas ni escribe mientras esté en TRUE (comprobado). Para reanudar, vuelve a `FALSE`.
2. **Un horario:** desactívalo en Claude → Programadas o en ChatGPT → Tareas programadas.
3. **OpenClaw:** `tools\openclaw\aaos-openclaw.ps1 stop`. Para quitar el autoarranque: `Unregister-ScheduledTask 'AAOS OpenClaw Gateway'`.

**Memoria.** El contexto vive en el [índice relacional privado](https://docs.google.com/spreadsheets/d/1s51m2VIiFyC7GxMDmm6KkAjgSoGKIeLsxpX9_hlTErA/edit), revisión 2026-12-10.1, y se consulta de forma selectiva. Para agregar conocimiento nuevo, el agente lo registra como propuesta en la pestaña Propuestas. Se aplica una revisión nueva solo con tu aprobación y QA (`tools/aaos_knowledge.py`). Las conversaciones completas no se guardan.
