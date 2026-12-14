# Alexander Agent OS V1.0 · guía de uso

> Vigente para el piloto Oficina Ejecutiva del 14 al 20 dic 2026. La configuración histórica de OpenClaw y colas no es el flujo actual. Ver [contrato operativo completo](OFICINA_EJECUTIVA_AAOS.md) y [checkpoint](../../CHECKPOINT_IMPLEMENTACION.md).

## Tu rutina como CEO

1. Abre [Oficina Ejecutiva · CEO](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit#gid=0).
2. Si cambian prioridades, edita B25:B30 (mandato). No cambies permisos, modelos o datos de otros agentes desde esa zona.
3. Consulta el último informe cerrado en CEO o en REPORTES. Descarta resultados que A01 no acepte.
4. Para una decisión que necesita tu criterio, responde por escrito con operación, destino, alcance y aprobación específica. Si se necesita una acción externa, no la confundas con una simple decisión de prioridad.
5. Para estudiar, crear o pedir auditoría independiente, usa [ChatGPT Dirección y Creación](https://chatgpt.com/g/g-p-6b19d389523081919437da7291ad512f/project). Para coordinación y decisiones con A01, [tarea de Jefe de Operaciones](https://claude.ai/scheduled-task/trig_01A7Fc9cQK6egUL8GdWcdLrz) o [Claude Operaciones](https://claude.ai/project/01a25ce2-0a8b-7525-92cd-fb8a26b1efa6).

| Cuándo (CDMX) | Agente | Dónde se entrega |
| --- | --- | --- |
| L–V 06:53 | A02 Carrera | TRABAJO (propia fila; máximo 3 candidatas válidas) |
| L/Mi/V 09:52 | A03 Negocio | TRABAJO (hasta 2 oportunidades verificadas) |
| L–V 18:00 | A04 Aprendizaje | TRABAJO (5 sesiones de estudio del piloto) |
| Diario 20:30 | A01 Jefe | REPORTES y plan del día siguiente |
| Diario 08:41 | Duet | Briefing del informe CERRADO de ayer, sin repetir investigación |
| Bajo demanda | A05 / QA | Entregable técnico o revisión bajo alcance aprobado |

La rutina puede conservar conversación de historial, pero no necesitas buscar cada salida. Los informes claros son el objetivo. Si no hay candidato válido, se registra SIN_RESULTADO, no se rellena. El piloto finaliza 20 dic, cierre en A01 ese día; Duet configurado para informar el cierre final el 21 y pausarse. Esos resultados aún requieren verificación real.

## Seguridad y pausa

- Pausa global: [CONTROL_AAOS](https://docs.google.com/spreadsheets/d/1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M/edit) B2 = TRUE bloquea nuevas actuaciones del agente; FALSE permitido solo si todos los demás controles cumplen.
- Pausa solo de oficina: Oficina CONTROL!B2 = FALSE. No equivale a cancelar procesos ya en vuelo; comprueba la ejecución y su efecto antes de reanudar.
- Pausa de una rutina: desactivarla en la superficie de Claude/ChatGPT, sin eliminarla.
- **OpenClaw congelado:** Gateway detenido y autoarranque deshabilitado; no usar como interfaz diaria ni reactivarlo sin aprobación. No desregistrar la tarea ni borrar sus archivos.
- El jefe dirige y revisa, no aprueba gasto, postulación, contactos, publicación, permisos ni cambios productivos. En estas decisiones conserva autorización humana.

## Memoria compartida

[Índice relacional privado](https://docs.google.com/spreadsheets/d/1s51m2VIiFyC7GxMDmm6KkAjgSoGKIeLsxpX9_hlTErA/edit) rev. 2026-12-10.1; consulta de forma selectiva y contraste con Drive original. A01 detecta conocimiento durable durante el cierre, máximo una propuesta PENDIENTE al día sin duplicados y con evidencia. No memoriza conversaciones completas. El CEO y QA aprueban antes de que A05 actualice documentos o una revisión versionada del grafo. Consultar [continuidad de memoria](CONTINUIDAD_MEMORIA_Y_PREFLIGHT.md).

**Estado:** A01 realizó un precheck de lectura/escritura PASS, verificado por ChatGPT. El primer cierre completo y las escrituras de A02–A04, la propuesta de memoria si procede y la entrega de Duet necesitan evidencia de ejecución. No afirmar que ya ocurrieron.
