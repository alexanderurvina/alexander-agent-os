# Continuidad contextual y preflight profesional

## Adenda vigente · Oficina y memoria (14 dic 2026)

El índice contextual [AAOS-CTX](https://docs.google.com/spreadsheets/d/1s51m2VIiFyC7GxMDmm6KkAjgSoGKIeLsxpX9_hlTErA/edit) sigue vigente en revisión 2026-12-10.1: 59 entidades, 64 afirmaciones, 128 filas relacionales y una contradicción. La verificación del 14 dic encontró Propuestas!A1:M20 sin propuestas; no se ha publicado nueva revisión desde el corte. La [Oficina Ejecutiva](https://docs.google.com/spreadsheets/d/1Y6QD27X_2zf6K2YIHNjRlKvDMqkYMfXdJk2TON9AxmY/edit) conserva estado operativo de su piloto, no es memoria institucional. OpenClaw queda congelado.

A01 incorpora memoria evolutiva en el cierre 20:30. Solo si un resultado aceptado o decisión explícita aporta afirmación durable, verificable y nueva, propone un registro PENDIENTE, máximo uno/día. Verifica Manifiesto, Entidades, Propuestas en el rango definido, relaciones pertinentes y contradicciones; contrasta original y evita duplicados. No registra chats completos, hipótesis, tareas, pruebas sintéticas, propuestas rechazadas ni información privada ajena. Si no hay evidencia, permiso exacto o presupuesto restante, difiere.

**Cadena autorizada:** propuesta → aprobación humana y QA independiente → encargo A05 específico → modificación de originales en Drive → reconstrucción y revisión versionada → publicación privada y comparación de huellas. No habilitar sincronización indiscriminada. La única escritura de A01 fuera de Oficina es A:M de una fila libre acotada en Propuestas (estado PENDIENTE, revision_destino vacía); no cambia Manifiesto, Entidades, Relaciones, Contradicciones ni originales. Ver [contrato operativo](OFICINA_EJECUTIVA_AAOS.md). Configurado, pendiente primera ejecución real.

A02 conserva los rangos y restricciones que siguen, y añade la autorización específica del 14 dic: alertas de vacantes de LinkedIn, OCC y Computrabajo en Gmail, mediante remitente oficial + asunto de alerta + ventana reciente, metadatos primero, hasta 10 coincidencias. Si filtro no aplicable, no leer correo. Ningún otro agente lee Gmail. Los límites actuales de deduplicación de A02 son Vacantes y Bitácora hasta 50 filas y Radar solo A/B, sin ampliar al fallar. Los bloques históricos de hasta 250 filas no son autorización del nuevo piloto.

## Preflight histórico y fuentes originales

## Arranque

Leer CHECKPOINT_IMPLEMENTACION.md en la raíz. La memoria contextual vigente 2026-12-10.1 se conserva localmente en C:/Users/there/Documents/Codex/Alexander-Agent-OS/memoria-contextual/2026-12-10.1. MANIFEST.json fija la revisión y las huellas. CONTEXT_BOOTSTRAP.md explica recuperación y reconstrucción. El repositorio contiene el grafo técnico separado. Los elementos del corpus personal y el constructor contextual están en la carpeta privada local. Antes de usarla, verificar identidad, alcance y manifiesto. Las tareas operativas se consultan en Sheets.

## Preflight

Registrar objetivo, agente, conector/cuenta, ID, versión, pestaña o sección, columnas, límite, operación, destino, alternativa y condición de detención. Primero verificar metadatos y encabezados sin valores de datos. Si la firma cambia, falta acceso o el conector amplía la lectura, detener. Enviar al conector solo los rangos generados, comparar su solicitud real con el plan y auditar el rango devuelto. El generador local no intercepta llamadas autónomas del proveedor. La cuenta conserva sus permisos efectivos y las revisiones del supervisor siguen siendo necesarias.

### A01

| Fuente | Secciones del extracto previsto | Destino autorizado futuro |
| --- | --- | --- |
| OBJETIVOS_Y_CRITERIOS · 1OikndhI5ITDP6qCeQDOt6wdp-bXtsGncQ-ulAYL-dh4 | Objetivos, criterios, restricciones laborales | Dirección y Creación |
| ESTADO_ACTUAL · 1t0td_S1VvGCJHY3AJicmHarrvIau1y-JMVAIgQRrDBk | Prioridades, hitos y bloqueos relevantes | Dirección y Creación |
| PROTOCOLO_OPERATIVO · 1H-45L8XbhabKpoA3N-OvdfpAYq-nvUgZuhLy7yhEpLY | Roles, QA y escalamiento | Dirección y Creación |
| PERFIL_MAESTRO · 1GqsuvzWaEROzuXDwwLCuiKpI-zD7h8gIZsnQouqeAcU | Perfil profesional, competencias y experiencia pertinente | Extracto compartible solo tras aprobación |

Cada extracto requiere ID original, sección, versión, fecha de origen si consta, fecha de revisión, procedencia, alcance, responsable (titular/Chief of Staff) y vigencia. Un extracto vencido pierde prioridad frente al original. Sin lectura selectiva, usar un extracto previamente autorizado o pedir autorización concreta. Metadatos disponibles no acreditan contenido; registrar aparte disponible, desactualizado, no comprobado y alternativa. El contexto local puede orientar con la vigencia y autorización de sus afirmaciones.

### A02

| Fuente y pestaña | Columnas permitidas tras cotejar encabezados | Exclusiones |
| --- | --- | --- |
| SEGUIMIENTO_VACANTES · 1GKiRTri4NRNSYVSLj2fWQKetwShQrvyPa8gY5B2O7fM · Vacantes | A ID, C Fecha de publicación, D Empresa, E Puesto, G Ubicación, H Modalidad, I Salario publicado, J Fuente, Q Estado. Rangos de una columna, hasta 50 filas. | M evidencia libre, K URL, U observaciones, el resto por defecto. N requisitos solo mediante extracto saneado autorizado. Vigencia externa queda sin verificar. |
| Mismo libro · Bitácora de búsqueda | A fecha/hora, B ventana, D revisadas, E nuevas, F IDs. Hasta 50 filas. | C, G, H y cualquier texto o referencia ajena. |
| Radar de Empleo · Postulaciones · 1NG8HlILxY3c_ktTWSWlOhmymygNR0HriEczTfGii_Ow | A Empresa y B Puesto. Bloques acotados de hasta 250 filas para cubrir historial; conservar cobertura real. | H y resto. E Estado solo en una futura lectura puntual aprobada de una fila vinculada. |

Usar ID limpio si aparece y se valida en ambas fuentes. En el esquema observado, Postulaciones carece de ID de vacante, así que el cotejo base usa empresa y puesto. Un resultado ambiguo queda pendiente. Revisar solo las partes fallidas de A01/A02 cuando exista nueva autorización. Mantener el briefing privado local y excluir correos, enlaces privados y cualquier contenido del piloto que excedió el alcance.
