# Alexander Agent OS · proceso creativo (diciembre de 2026)

Este documento narra cómo se concibió, diseñó, auditó, construyó y cerró AAOS V1.0. La fuente técnica canónica es `CHECKPOINT_IMPLEMENTACION.md`, que funciona como bitácora por fases. Aquí se explican las decisiones, los giros y las lecciones.

## 1. El problema

Alexander estaba en plena transición profesional hacia la analítica de negocio. Al mismo tiempo buscaba empleo, estudiaba, trabajaba como freelance de Excel/VBA y desarrollaba su proyecto musical. El trabajo periférico (búsqueda y seguimiento de vacantes, prospección, documentación, agenda y reportes) le quitaba tiempo de estudio y creación.

Principio rector: **Alexander estudia, crea y decide. AAOS comprende, recupera, organiza, coordina, ejecuta, verifica y mantiene.**

Restricciones que puso desde el inicio:
- Google Drive y los documentos existentes son la base; nada de estructuras paralelas.
- Sin APIs de pago adicionales, con posibilidad de pasar más adelante a planes gratuitos.
- Cada proveedor conserva su propia memoria.
- Alexander no debe convertirse en administrador permanente de agentes.

## 2. Diseño con revisión cruzada entre IA

La primera arquitectura se diseñó con ChatGPT. Antes de implementar nada se fijó un protocolo de tres etapas:

1. **Claude audita.** Dictamen: la dirección era correcta, pero la arquitectura estaba sobredimensionada. Recomendó quitar SQLite (una segunda fuente de verdad), congelar n8n, Ollama y los MCP propios, reducir nueve agentes a un núcleo pequeño con QA cruzada, y usar Apps Script como **brazo ejecutor determinista**: una cola en Sheets, un disparador y operaciones en lista permitida. Así se evitaban los recurrentes errores de «no puedo editar en Drive».
2. **ChatGPT corrige la arquitectura.**
3. **Antigravity valida técnicamente** y prepara el plan ejecutable.

Resultado: la **arquitectura híbrida E** (ADR-001). Apps Script + Sheets + buzones para lo determinista, tareas en la nube de Claude/Cowork para los agentes y Antigravity como taller secundario. Se descartó todo lo que exigiera tener el PC encendido, porque el equipo tenía 7.8 GB de RAM.

Decisiones clave registradas en `docs/04_REGISTRO_DECISIONES.md`:
- Política autoritativa en ScriptProperties con aprobación mediante una Web App «Only myself».
- Cadena SHA-256 en la bitácora, que deja evidencia de alteraciones aunque no pueda impedirlas.
- Estado RECONCILING antes de reintentar. No se promete *exactly-once*: se verifica el destino.
- Sin *polling* desde CLIs locales, por los límites de cuota.

## 3. Construcción en sandbox (9 de diciembre)

Antigravity recuperó la implementación v3 y Codex tomó la ingeniería. Todo ocurrió en un sandbox aislado (`SANDBOX_OS_ORQUESTACION`, `SANDBOX_VACANTES`); la carpeta productiva TRANSICIÓN PROFESIONAL no se tocó.

| Hito | Qué demostró |
| --- | --- |
| AAOS-E2E-01/02 | Cola → dispatcher → efecto único. El duplicado se canceló por idempotencia. |
| AAOS-CLAUDE-01/02 | Claude escribió en su buzón y el dispatcher ejecutó y verificó. Ensayo programado y acotado, con retiro del temporizador al terminar. |
| Regresión de autonomía | Bloqueo concurrente, pausa (`SYSTEM_PAUSED`), destino no permitido rechazado. |
| Graphify local | Grafo técnico saneado del código, sin extracción semántica ni publicación. |
| **AAOS-GPT-02 · PASS** | Delegación autónoma ChatGPT → Claude → Apps Script, sin transferencia manual (recibo EX-60c6bad1). |
| Piloto A01/A02 | Briefing supervisado de solo lectura sobre el radar laboral real. Resultado parcial, cerrado con honestidad. |

## 4. Memoria y grafo contextual (10 de diciembre, mañana)

La pregunta era cómo comparten contexto los agentes sin cargar todo en cada consulta. Respuesta: un **grafo contextual** (AAOS-CTX 2026-12-10.1, con 164 nodos y 217 relaciones). Cada afirmación lleva procedencia, vigencia, tipo y contradicciones explícitas, como el caso NIKE-SALIDA. A partir de él se proyecta un **índice relacional** en Sheets: Manifiesto → Entidades → rango de Relaciones → vecinos. Un agente lee solo las filas de la entidad que necesita.

Sobre esa base se construyeron:
- **AAOS-ROUTE-1**: un enrutador que clasifica cada solicitud. Puede responder directamente, recuperar contexto, generar código, crear un entregable, delegar, consultar el estado, pedir aprobación o proponer una actualización de memoria.
- `aaos_graph.py`, `aaos_graph_mcp.py`, `aaos_delegate.py` y `aaos_knowledge.py`. Este último gestiona propuestas versionadas y nunca sobrescribe una revisión.

## 5. Interfaz universal: OpenClaw (10 de diciembre, tarde)

Hacía falta una puerta única para conversar sin elegir agente. Se instaló OpenClaw en un perfil aislado:
- Gateway solo en loopback, con autenticación por token.
- OAuth de OpenAI.
- MCP aaos-graph.
- Herramienta `aaos_delegate`, que registra tareas en COLA_TAREAS por Composio y recupera el resultado por ID.

Companion se emparejó, pero su panel no pudo validarse: el tiempo de espera era menor que el arranque en frío. Se aplicó la regla de no bloquear el proyecto por una incidencia secundaria y la TUI sobre el mismo Gateway pasó a ser la interfaz de V1.0.

Durante la tarde, Claude Code sustituyó a Codex como responsable técnico por la cuota de este último.

## 6. Cierre de V1.0 (10 de diciembre, noche)

Alexander pidió terminar el producto con una directiva explícita de cierre. Requisitos R01–R08, prohibición de abrir fases nuevas y autorizaciones agrupadas en una sola intervención. Lo que se hizo:
- **Una sola decisión humana:** qué horarios activar, publicar el índice y configurar el autoarranque.
- **Pausa legible desde la nube:** `CONTROL_AAOS!B2`, porque el `SYSTEM_PAUSED` de Apps Script no era accesible para los agentes en la nube.
- **Horarios:**
  - En Claude: A02 Carrera (L–V 07:00), A03 Negocio (L/Mi/V 10:00) y revisión semanal (viernes 17:00).
  - En ChatGPT: A04 Aprendizaje (L–V 18:00).
- **Pruebas en vivo:**
  - Con la pausa en TRUE no hubo escrituras.
  - Con FALSE, la tarea sintética pasó de PENDING a DONE.
  - Una tarea prohibida (enviar un correo) quedó en BLOCKED con su motivo.
- **R02 remoto aprobado** en ChatGPT y Claude: consultas de dos saltos con trazabilidad completa.
- **Autoarranque del Gateway** y acceso directo en el escritorio.
- **Guía de uso de una página.**

## 7. Lecciones

1. **Auditar antes de construir ahorró más de lo que costó.** La reducción del alcance fue la decisión de mayor valor.
2. **Lo determinista va en código y el juicio va en los agentes.** Apps Script ejecuta; los LLM proponen y verifican.
3. **Evidencia antes que declaraciones.** Cada fase cerró con IDs de log, filas releídas y hashes. «Configurado» no es lo mismo que «operativo».
4. **El checkpoint fue el relevo entre IA.** Varias IA trabajaron en paralelo, y en un momento se duplicó la publicación del índice porque una sesión no lo había registrado. Hubo que conciliar contra las fuentes reales.
5. **La seguridad es por capas.** Prompts restrictivos, interruptor de pausa, filas propias, idempotencia y aprobación humana. Ninguna capa basta sola.
6. **Una alternativa funcional vale más que una interfaz perfecta.** La TUI resolvió lo que Companion no pudo.

## 8. Pendientes de V1.1

- QA de AAOS-A05-0CE872F5.
- Arranque en frío del Gateway tras reiniciar.
- Panel de chat de Companion.
- Acotar los conectores de cada horario.
- Brief diario integrado en Claude Duet.
- Mejoras motivadas por el uso real.

## Historial de commits

Las 34 revisiones previas a este documento (`git log --reverse`) documentan el avance minuto a minuto, desde «Recover Alexander Agent OS v3 sandbox implementation» (9 dic, 10:41) hasta «Close AAOS V1.0» (10 dic, 20:53).

## Epílogo · 14 de diciembre de 2026: de infraestructura a oficina

El titular comprobó que la reducción de infraestructura no bastaba: necesitaba un jefe que dirigiera, planificara, asignara recursos, revisara y consolidara resultados útiles. Se congeló OpenClaw y su autoarranque conservando archivos. Una auditoría de resultados previos mostró cuatro candidatas de carrera sin validación completa y ninguna oportunidad comercial vigente acreditada. Se creó y verificó una única Oficina Ejecutiva privada, reutilizando las rutinas existentes. A01 diario en Sonnet Manual coordina la asignación por complejidad; los agentes registran evidencia en filas propias; Duet distribuye el reporte del jefe, no vuelve a investigar. A través de una prueba manual A01 escribió un recibo y se verificó por lectura independiente. Pendiente demostrar ciclo completo, no prometer utilidad sin evidencia.

La memoria evolutiva se incorporó al cierre del jefe como propuestas PENDIENTE con aprobación y QA, no actualización indiscriminada. La nueva oficina es una excepción expresamente autorizada al principio de evitar estructuras paralelas: separa estado operativo del piloto de memoria y sandbox sin duplicar los originales. Esta decisión se documenta en [contrato de Oficina](projects/OFICINA_EJECUTIVA_AAOS.md) y ADR-007–012. El objetivo sigue siendo trabajo útil para estudiar, crear y decidir.
