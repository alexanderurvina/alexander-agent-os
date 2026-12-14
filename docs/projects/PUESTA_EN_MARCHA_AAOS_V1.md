# AAOS V1.0 · puesta en marcha programada para aprobación

> **Archivo histórico (9–10 dic 2026).** Esta propuesta/ensayo describe el arranque anterior; no es autorización para reactivar horarios, escribir en producción o modificar los actuales. Desde el 14 dic rige la [Oficina Ejecutiva](OFICINA_EJECUTIVA_AAOS.md) y el [checkpoint vigente](../../CHECKPOINT_IMPLEMENTACION.md). A01 está activo como jefe diario, A04 en ChatGPT y OpenClaw congelado.


## Estado

A01, A02 y A03 están configurados en Claude Operaciones. A04 y QA están configurados en ChatGPT Dirección y Creación. A05 está configurado por AGENTS.md en Codex para trabajo bajo demanda. Las instrucciones de ambos Projects se guardaron y cotejaron. La memoria AAOS-CTX 2026-12-10.1 se recupera mediante Composio en el alcance ya demostrado. Colas, bitácora, buzones, controles y dispatcher permanecen en su ámbito de sandbox. Ningún horario de la tabla se activó.

Claude Programadas está disponible y mostró cero programaciones AAOS activas en el inventario visible. Una ejecución única de Claude en la nube ya demostró acceso a Sheets en sandbox. Eso acredita la superficie, con confirmación todavía pendiente de identidad, granularidad, fuentes productivas y herramientas disponibles dentro de cada ejecución recurrente. El formulario ofrece «Entre semana» y «Semanal». Lunes/miércoles/viernes se debe guardar como una regla semanal con tres días si la superficie la admite, o como tres reglas semanales sin solapamiento. Para A04 se propone que Claude prepare material en la nube y que ChatGPT siga siendo la superficie de estudio. No se presupone que una tarea en ChatGPT pueda abrir el Project o sus conectores.

## Horarios y alcance propuesto

Todos en **America/Mexico_City**. Cada ejecución comienza recuperando solo el contexto aprobado y comprobando cuenta, superficie, permisos, rangos y herramientas. Si falta una capacidad o excede el permiso, registrar el bloqueo y terminar. Para esta primera puesta en marcha, el destino escrito es el propio resultado privado de la ejecución en Claude. No se solicita escritura en Sheets, Drive ni buzones productivos.

| Horario | Agente y salida privada | Conectores y fuentes propuestas |
| --- | --- | --- |
| L–V 08:00 | A01 · Prioridades, dependencias, bloqueos y decisiones | Composio sobre [extracto AAOS-CTX](https://docs.google.com/document/d/1PTsnvDyEAoVv53u6oe4k9-YMnckxehP4tw7qkWb7Mns/edit) y extractos profesionales acotados que ya estén autorizados y accesibles en esa sesión. Si los resultados previos de AAOS no están disponibles, indicar cobertura. |
| L–V 07:00 | A02 · Candidatas y seguimiento para revisión | Sheets con identidad y parámetros verificables, o extracto por Composio con esos mismos controles. Solo los 16 rangos de AUTORIZACION_AGRUPADA_A01_A02.md, sin ampliarlos por fechas automáticamente. Para detectar oportunidades nuevas, leer anuncios públicos de portales oficiales. Sin clicar flujos de postulación ni enviar mensajes. |
| L/Mi/V 10:00 | A03 · Oportunidades relevantes y borrador de propuesta | Composio sobre [CATALOGO_SERVICIOS](https://docs.google.com/document/d/1czJichqnF6CuIxa6xDbsCmkq9uqgISoRM05Iob01P64/edit) solo si se concreta lectura autorizada del catálogo o se obtiene extracto aprobado; descubrimiento en fuentes comerciales públicas oficiales. Pipeline [SEGUIMIENTO_COMERCIAL](https://docs.google.com/spreadsheets/d/1QPxbG7ctwrSkhQvWNGpUxRH3EKMtKrXs6E36QXTDcIs/edit) queda fuera de acceso programado mientras falte una lista de campos y rangos autorizada. |
| L–V 18:00 | A04 · Material para una sesión, ejercicio y autoevaluación | Preparación en Claude; estudio en ChatGPT. Composio sobre [PLAN_ESTUDIO](https://docs.google.com/document/d/1R1a5DVdT_n9FXonyJygaGFJgu5QXBnA_6TCCchZmQxM/edit), limitado al extracto aprobado si la lectura completa excede el alcance. Registro de avances fuera de este arranque. |
| Viernes 17:00 | A01 · Revisión semanal y decisiones | Composio para contexto y lecturas autorizadas; incluir únicamente resultados AAOS privados que la programación pueda recuperar. Señalar la cobertura y dejar QA en ChatGPT bajo demanda. |

A05 bajo demanda en Codex. Antes de habilitar horarios, cotejar reloj y recurrencia, destino privado y herramientas efectivas, comprobar duplicados y observar la primera ejecución legítima. Duplicar una operación con resultado incierto requiere reconciliar antes. Para pausar, desactivar los cinco horarios o sus reglas equivalentes en Claude → Programadas; detener ejecuciones en curso y confirmar que no haya próxima ejecución. Para sandbox se conserva por separado SYSTEM_PAUSED y su inventario de activadores. Esta aprobación no requiere modificar Apps Script.

## Autorización única propuesta

> Apruebo los cinco horarios y alcances descritos para entregables privados de lectura. Autorizo usar las cuentas y conectores ya vinculados, las fuentes y rangos aquí delimitados y la consulta de fuentes públicas oficiales para A02 y A03. El único destino de escritura autorizado es el resultado privado de cada ejecución. La activación queda condicionada a verificar horario, identidad, herramientas, alcance, ausencia de duplicados y mecanismo de pausa. Si cualquiera falla, conservar esa programación desactivada e informar. Excluyo contacto externo, postulaciones, publicación, cambios de permisos, escrituras en Drive, Sheets, colas o buzones, y activadores productivos de Apps Script.

Una fase de orquestación productiva posterior requiere aprobar el libro operativo, buzones y destinos productivos concretos, scopes, operaciones y allowlist. Esos recursos no se sustituyen por los de sandbox. Una vez aprobados, se reutiliza el contrato de AAOS-GPT-02, con identificador, dependencias, clave idempotente, QA, auditoría, revisión y pausa, sin incorporar un segundo orquestador.
