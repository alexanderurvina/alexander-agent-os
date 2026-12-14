# AAOS V1.0 · Oficina Ejecutiva (contrato operativo)

**Vigencia del piloto:** 14–20 diciembre 2026, Ciudad de México. Configuración guardada y Oficina habilitada; preflight A01 PASS, ciclo completo todavía pendiente al corte. Este documento prevalece para la oficina sobre manuales y pilotos históricos del 9–10 de diciembre. No concede permisos técnicos ni reemplaza el protocolo institucional; las acciones del proveedor deben verificarse en su superficie.

## 1. Accesos privados y fuentes de verdad

Los enlaces siguientes pertenecen al repositorio privado. No publicarlos ni ampliar su audiencia.

| Recurso | Uso |
| --- | --- |
| [Oficina Ejecutiva · CEO](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit#gid=0) | Mandato del titular, vista vertical del último informe cerrado y estado de memoria. |
| [TRABAJO](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit#gid=657851007) | Planes, presupuesto, salidas y revisión. |
| [REPORTES](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit#gid=89097420) | Un cierre por fecha. |
| [CONTROL](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit#gid=983284442) | Habilitación, periodo, límites y modelos objetivo. |
| [Pausa global](https://docs.google.com/spreadsheets/d/1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M/edit) | `CONTROL_AAOS!B2` (solo lectura por agentes). |
| [A01](https://claude.ai/scheduled-task/trig_01A7Fc9cQK6egUL8GdWcdLrz) · [A02](https://claude.ai/scheduled-task/trig_01EWPBiYm3mLZxTsrQ7szY7v) · [A03](https://claude.ai/scheduled-task/trig_01SZcwWcoYGbdz1kMFArTYWJ) | Tareas existentes en Claude; permisos Manual. |
| [A04 en ChatGPT](https://chatgpt.com/scheduled) | Tarea existente «AAOS A04 · Learning Agent». |
| [Duet](https://claude.ai/duet?pane=tasks&full=on) | Distribución de informe; no investigación. |
| [Extracto, manifiesto y arranque](https://docs.google.com/document/d/1PTsnvDyEAoVv53u6oe4k9-YMnckxehP4tw7qkWb7Mns/edit) | Memoria contextual autorizada en Google Docs. |
| [Índice relacional](https://docs.google.com/spreadsheets/d/1s51m2VIiFyC7GxMDmm6KkAjgSoGKIeLsxpX9_hlTErA/edit) | Consulta selectiva y propuestas pendientes. |

Drive guarda conocimiento y políticas originales; la Oficina guarda el estado operativo de este piloto; el índice es derivado. La cola histórica `COLA_TAREAS` y Apps Script siguen limitados a sandbox. No usar uno para simular lo otro.

## 2. Mandato del CEO y ciclo diario

```mermaid
sequenceDiagram
    participant CEO as Alexander (CEO)
    participant O as Oficina Ejecutiva
    participant A01 as Jefe A01
    participant A as A02/A03/A04
    participant D as Duet
    CEO->>O: Mandato B25:B30
    A01->>O: Plan de siguiente día · D:M
    A->>O: Verifica ID, fecha, pause y RUN
    alt RUN y controles comprobados
        A->>A: Ejecuta dentro de presupuesto y alcance
        A->>O: Escribe N:V (una vez) y verifica
    else HOLD, SKIP o bloqueo
        A-->>O: No trabajo costoso ni escrituras fuera de alcance
    end
    A01->>O: Revisa W:Z y cierra REPORTES B:M
    D->>O: Lee exclusivamente informe de ayer CERRADO
    D-->>CEO: Máx. 120 palabras y vínculo a reporte
```

En la pestaña CEO, el titular edita únicamente `B25:B30` para prioridades, entregable clave, límites y decisiones. Una instrucción CEO no equivale a un cambio de OAuth ni autoriza pagos, contactos, despliegues o acceso distinto. A01 examina `CEO!A24:B31` y, si hay contradicción de permisos o presupuesto, registra HOLD. El panel `CEO!A14:B22` muestra solo el último informe CERRADO.

Para conversación directa con el jefe, abrir su tarea o última sesión. Una consulta manual no transforma una charla en mandato persistente: si cambia el trabajo futuro, registrar en la Oficina. No usar «Ejecutar ahora» para duplicar un cierre; el precheck del 14 antes de las 20:00 fue una excepción única ya utilizada.

| Rutina | Hora CDMX | Configuración verificada el 14 dic |
| --- | --- | --- |
| A02 | L–V 06:53 | Sonnet 5.5, Manual; nuevo contrato |
| A03 | L/Mi/V 09:52 | Sonnet 5.5, Manual; nuevo contrato |
| A04 | L–V 18:00, cinco sesiones | ChatGPT; prompt con Office y control |
| A01 | Diario 20:30 | Sonnet 5.5, Manual; activo; revisión semanal anterior pausada |
| Duet | Diario 08:41 | Rutina única existente, otras dos redundantes pausadas |
| A05 / QA | Bajo demanda | Encargos y permisos explícitos, no cron adicional |

El 20 dic A01 evalúa el piloto completo. No hay nuevos trabajos después del 20. Duet tiene instrucción de mostrar cierre final el 21 y pausarse; el cese efectivo debe verificarse, no asumirse.

## 3. Contrato de trabajo y separación de escrituras

`TRABAJO!A1:Z22`: encabezado + 21 filas fijas (3 agentes × 7 fechas). ID `A02-2026-12-15` es ejemplo de formato, no una nueva tarea. Para día de diciembre d dentro de 14–20:

| Agente | Fila r | Campos escribibles |
| --- | --- | --- |
| A02 | 2 + 3 × (d − 14) | N:V de su propia fila |
| A03 | 3 + 3 × (d − 14) | N:V de su propia fila |
| A04 | 4 + 3 × (d − 14) | N:V de su propia fila |
| A01 | Filas actuales de A02–A04 | W:Z revisión del jefe; D:M del siguiente día; REPORTES B:M de su fecha |

| Columnas | Contrato |
| --- | --- |
| A:C | ID, fecha CDMX, agente (identidad; no reescribir) |
| D:M | Prioridad, complejidad, modelo, tokens objetivo, límite de llamadas, objetivo, fuentes, aceptación, RUN/HOLD/SKIP, dependencias |
| N:V | Estado, entregable, evidencia, autocontrol, tokens reales/NO MEDIDO, llamadas, correcciones, bloqueo, hora |
| W:Z | Revisión jefe, motivo, decisión CEO, fecha/hora revisión |

`REPORTES!A1:M8`: r = d − 12; A fecha; B:M estado, decisiones CEO, entregas aceptadas, rechazos, plan siguiente, consumo, bloqueos, QA, modelo, llamadas, hora y evidencia. B=CERRADO es requisito de distribución; no volver a generar un cierre. El reporte debe ser breve y distinguir hechos de decisiones; Duet no vuelve a revisar agentes ni lee correo.

**Controles previos:** pausa global FALSE, OFFICE_ENABLED TRUE, fecha piloto, ID coincidente, L=RUN, N=PENDIENTE, fuentes y escritura exacta disponibles. Si falla algo, detenerse; si el resultado de una escritura es incierto, verificar sin reintentar. Una escritura acotada y relectura posterior. El modo Manual puede requerir aprobación puntual; nunca usar «Omitir aprobaciones» para saltar límites.

### Aceptación por agente

- A02: máximo 3 vacantes nuevas. Verificar URL, vigencia, requisitos, salario/horario, duplicados dentro de cobertura autorizada. No presentar candidatos con condición decisiva incompatible o desconocida como aprobados. Empleo: analítica, BI, rentabilidad, consultoría, roles afines. Sin ventas frías, atención principal al cliente, retail, almacén, CEDIS o programación intensiva.
- A03: máximo 2 oportunidades comerciales vigentes. Necesidad observable, enlace directo, ajuste, disposición de pago si publicada, riesgo y siguiente paso. Sin contactar; propuesta sin enviar solo si hay candidato comprobado. No convertir anuncios históricos o fragmentos no validados en oportunidades.
- A04: sesión de 45–60 min, objetivo medible, ejemplo reproducible (datos sintéticos identificados), ejercicio y tres preguntas/soluciones; resultado numérico coherente. Avance del titular solo con evidencia. Sin Gmail ni lecturas ajenas. Máximo 600 palabras más datos/código indispensable.
- Todos: pueden registrar SIN_RESULTADO o BLOQUEADO si la evidencia no permite entregar. Autocontrol PASS/FAIL, una corrección. A01 no aprueba trabajo sin evidencia; su revisión de gestión no es QA independiente.

## 4. Presupuesto y mínimo acceso

| Nivel | Recurso | Tokens objetivo | Llamadas máximo |
| --- | --- | ---: | ---: |
| 0 | Sin modelo | 0 | 0 |
| 1 | Haiku o equivalente autorizado | 2,000 | 3 |
| 2 | Sonnet / ChatGPT estándar | 6,000 | 8 |
| 3 | Opus / razonamiento avanzado | 12,000 | 12 |

Todos son objetivos de planificación, no un mecanismo técnico de corte de tokens. A01/A02/A03 tienen Sonnet 5.5 y 6,000 tokens objetivo / 8 llamadas; A04 6,000 / 4; A05 solo bajo demanda, objetivo nivel 3. A01 puede bajar el presupuesto o marcar HOLD si requiere otra asignación; no cambia el modelo real, compras, permisos o programación por su cuenta. Si no se mide, NO MEDIDO. Incluir en máximo las lecturas, investigación, escritura y verificación; reservar estas últimas antes de investigar.

A02 conserva lectura acotada a los originales autorizados en [preflight](CONTINUIDAD_MEMORIA_Y_PREFLIGHT.md), rango visible de Vacantes/Bitácora hasta 50 filas; Radar de Postulaciones solo A/B. Gmail exclusivamente alertas de LinkedIn, OCC y Computrabajo, filtro combinado proveedor/remitente oficial, asunto laboral y últimos 7 días, metadatos primero, hasta 10 coincidencias; sin conversaciones, recibos, adjuntos, mensajes directos ni otros correos. Prueba del filtro por ChatGPT: consulta funcionó y devolvió 0 coincidencias en los tres filtros, no demuestra inexistencia de todas las alertas ni ejecución programada de A02.

A03 conserva CATALOGO_SERVICIOS y fuentes públicas autorizadas; no lee SEGUIMIENTO_COMERCIAL, Gmail, contactos ni chats. A04 solo control global, Oficina y contexto de aprendizaje autorizado. A01 solo control y Oficina, excepción de memoria de sección 5. Duet solo control y REPORTES. A05 local bajo encargo.

**Limitación:** en las rutinas de Claude, la restricción de conectores por herramienta no se pudo guardar y verificar. Los conectores pueden compartir propietario OAuth; restricciones de prompt y columnas no son una ACL. Se mantienen permisos Manual, nunca permiso general por conveniencia. El rango extra autorizado para memoria no amplía el OAuth. No escribir otros libros ni tocar el sandbox.

## 5. Memoria evolutiva bajo control

Durante el cierre, únicamente tras revisar entregas y reservar presupuesto del reporte, A01 identifica hasta una afirmación nueva durable y verificable (decisión explícita, avance ya comprobado, conocimiento reutilizable o corrección sustentada). Si no hay candidato, no consulta ni escribe memoria.

1. Verifica `Manifiesto!A1:B13`, `Entidades!A1:F60`, `Propuestas!A1:M20` del [índice privado](https://docs.google.com/spreadsheets/d/1s51m2VIiFyC7GxMDmm6KkAjgSoGKIeLsxpX9_hlTErA/edit); vigente SI y revisión. Solo relaciones del rango pertinente, hasta 40 filas; si contradicción, consulta ambos lados cuando haya presupuesto.
2. Compara evidencia original y excluye afirmaciones existentes, hipótesis, ejercicios sintéticos, conversaciones completas, datos personales ajenos o tareas rechazadas. Si la evidencia es insuficiente, el presupuesto no alcanza o hay conflicto sin resolver, DIFERIDA.
3. ID estable `MEM-A01-AAAA-MM-DD-01`, una propuesta por día máximo. Primera fila libre dentro de 2–20, ID ausente; no sobrescribir ni insertar filas. Escribe RAW solo en A:M de esa fila: id, fecha, proveedor, sujeto, relación, objeto, dominio, tipo, fuente, nota, contradice, estado PENDIENTE, revision_destino vacía. Verifica relectura después de escribir. Si la autorización puntual falta, detener.
4. En REPORTES, registra SIN NOVEDADES / PROPUESTA PENDIENTE / DIFERIDA y la decisión de CEO si procede, sin reporte adicional.
5. CEO aprueba o rechaza; QA independiente contrasta evidencia. A05 solo con encargo específico actualiza originales y usa `tools/aaos_knowledge.py` para revisión versionada; conserva antigua, reconstruye y verifica huellas, publica privado bajo aprobación y coteja el manifiesto. No publicar una propuesta automáticamente.

La memoria local y remota vigentes al 14 dic son 2026-12-10.1; no se ha verificado una nueva propuesta ni publicación en este contrato. La pestaña Propuestas mostró encabezados y filas 2–20 vacías. A01 nunca modifica Manifiesto, Entidades, Relaciones, Contradicciones, originales Drive o Graphify.

## 6. Evidencia y criterios de cierre

| Evidencia | Resultado / alcance |
| --- | --- |
| Control global | FALSE al verificar; Oficina CONTROL!B2 TRUE. No equivale a permiso de escritura general. |
| ACL Oficina | Solo propietario (verificada). |
| [Precheck A01](https://claude.ai/chat/6e3c239c-2d7d-8d57-8093-5ae649bde86e) | 14 dic, ejecución manual 14:41; recibo en REPORTES!M2 14:42 CDMX, observado directamente. Cuatro llamadas declaradas; la relectura del agente fue lanzada en paralelo a la escritura, después se corroboró de manera independiente. No cierre de negocio. |
| Línea base anterior al contrato | A02 cuatro candidatas, ninguna plenamente validada; A03 ninguna oportunidad vigente confirmada. No adjudicar esos resultados al nuevo piloto. |
| Office heredado | 21 filas trabajo, siete reportes; REPORTES!B2=PENDIENTE al corte. |
| Modelos, permisos y programación | Contratos guardados y confirmados; A01 restaurado y verificado Manual tras detectar «Omitir aprobaciones». |
| OpenClaw | Tarea Windows deshabilitada; endpoint `/readyz` rechazó conexión tras parada; runtime, estado y lanzador presentes. SHA-256 del lanzador `0CBB36200AE270D8514FB92D1DA7F96DA9825498F01F4663B553F7568343D5C1` igual antes/después. No borrar ni reactivar. |
| Memoria | Contrato activo, sin primera ejecución de propuesta verificada. |

**Próximos controles:** (a) A04 18:00: verificación de entrega N:V; (b) A01 20:30: verificar relectura, informe CERRADO, plan y QA; (c) Duet 15 dic 08:41: única entrega, si existe informe; (d) A02/A03 próximas ejecuciones: confirmar escritura y aceptación; (e) cierre 20 dic: entregados/aceptados, duplicados, correcciones, incidentes (meta 0), consumo real y decisión mantener/ajustar/pausar. No confundir estado programado, resultado observado y calidad aprobada. No ampliar arquitectura sin evidencia de utilidad.
