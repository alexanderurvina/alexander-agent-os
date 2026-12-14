# AAOS · recuperación, enrutamiento y delegación

> **Vigencia 14 dic:** las instrucciones locales y COLA_TAREAS de este documento conservan los mecanismos históricos de sandbox; no son el canal habitual de trabajo productivo. OpenClaw está congelado (autoarranque deshabilitado y puerto detenido). A01 asigna via [Oficina Ejecutiva](OFICINA_EJECUTIVA_AAOS.md) en filas fijas, agentes escriben exclusivamente su resultado, A01 revisa y Duet distribuye únicamente informe cerrado. No reactivar OpenClaw ni usar COLA_TAREAS de sandbox para trabajo productivo.

## Uso local

```powershell
python tools/aaos_graph.py route "Explícame SQL aplicado a mis objetivos profesionales"
python tools/aaos_graph.py query "Nike" --expected 2026-12-10.1 --budget 2400
python tools/aaos_graph.py path "Tectra" --to "Excel"
```

El adaptador lee la revisión vigente (`memoria-contextual/VIGENTE.json`; sin puntero, 2026-12-10.1), comprueba SHA-256 contra el manifiesto y limita profundidad, caracteres y relaciones. Mantiene juntos los lados de una contradicción y devuelve versión, evidencia y vigencia. Una revisión esperada distinta detiene la lectura. AAOS-ROUTE-1 clasifica: consulta simple, se responde sin memoria; contextual, se recupera evidencia; entregable u operación, se genera o se delega. En «A01, asigna a A04 …» prevalece el destinatario explícito.

## Consulta dinámica remota (ChatGPT y Claude)

`python tools/aaos_export_index.py <carpeta> --completo` proyecta **toda** la capa contextual autorizada: 59 entidades, 64/64 afirmaciones, 128 filas de adyacencia (cada afirmación bajo sus dos entidades), el caso NIKE-SALIDA y las 12 reglas de AAOS-ROUTE-1. Pestañas: Manifiesto, Entidades, Relaciones, Contradicciones, Capacidades y Propuestas. La nota se recorta al primer segmento saneado. No incluye la capa técnica de código, que se consulta localmente.

Protocolo en cada Project, vía Composio Google Sheets y sin cargar el índice completo:

1. Leer `Manifiesto!A1:B13` y `Entidades!A1:F60`. Comprobar `revision` y `vigente=SI`.
2. Resolver entidad o alias de la pregunta. Leer solo su `rango` de Relaciones.
3. Si hace falta un segundo salto, leer los rangos de los vecinos pertinentes, hasta unas 40 filas.
4. Si una fila tiene `contradiccion`, leer todos sus rangos en Contradicciones y presentar ambos lados.
5. Responder citando id, procedencia, tipo, vigencia y revisión. Sin evidencia, decirlo y no inferir.

La publicación del índice requiere aprobación. Se crea un Sheet privado nuevo en la subcarpeta de memoria, solo con el propietario. Después se cargan los CSV en RAW y se cotejan las huellas.

## Delegación histórica de sandbox (COLA_TAREAS, contrato existente)

`tools/aaos_delegate.py` convierte una ruta delegable en la fila A:L de `COLA_TAREAS`. El ID es `AAOS-<agente>-<hash>` y sirve de clave idempotente. Las INSTRUCTIONS en JSON llevan agente, ruta, objetivo, criterio, herramientas, evidencia del grafo, destino y restricciones. El responsable es Claude (A01–A03), ChatGPT (A04, QA) o Codex (A05). QA queda PENDING en operaciones con aprobación. No se aceptan objetivos con envío, publicación, postulación, contacto ni pago.

| Superficie | Registro | Ejecución | Retorno |
| --- | --- | --- | --- |
| ChatGPT / Claude Projects | Composio, anexo en COLA_TAREAS tras comprobar que el ID no existe (demostrado en GPT-02 y MEM-CTX-01). | Responsable en su superficie; programado en la nube si está autorizado. | RESULT, STATUS y HEARTBEAT_AT de la fila; consulta por ID. |
| OpenClaw | `aaos_delegate delegate` valida, registra en `delegaciones/SALIDA.jsonl` y devuelve el transporte. En el mismo turno, la app Composio de OpenClaw verifica que el ID no exista, anexa la fila a COLA_TAREAS y confirma con `sent`. Si Composio falla, la tarea queda en la bandeja y A05 la sube. | Igual. | OpenClaw lee la fila por ID con Composio, la guarda con `receipt` y la devuelve con `status`. |
| Codex / Claude Code (A05) | `aaos_delegate.py pending` y anexo Composio; `sent <ID> --rango` registra la confirmación. | Local. | `receipt` con la fila A:L leída. |

El dispatcher de Apps Script sigue limitado al sandbox y a sus destinos permitidos. Las tareas de entregable no lo requieren.

## Actualización versionada del conocimiento

`tools/aaos_knowledge.py`: `propose` o `import-csv`, que toma la pestaña Propuestas. Siguen `review --decision APROBADA|RECHAZADA` y `apply --to <rev>`, que crea una carpeta nueva y conserva la anterior. Al final, `promote <rev>`. La bitácora `propuestas/PROPUESTAS.jsonl` es de solo anexado. Detecta duplicados con alias y conflictos en la misma relación con otro objeto. El conflicto aprobado marca un caso de contradicción en ambos lados. Después de `promote`, se reexporta con `--completo` y se actualiza el Sheet con aprobación.

## Memoria en el cierre de A01 · 14 dic

A01 propone como máximo una afirmación durable con evidencia por día en Propuestas!A:M, estado PENDIENTE. Dedupe, revisión de vigente=SI, lecturas selectivas y conciliación de contradicción dentro de presupuesto. No escribe en originales, Manifiesto, Entidades o Relaciones. La aprobación humana y QA independiente preceden la tarea A05 que aplica la revisión y reconstruye/publica con huellas comparadas. No activar hooks, sincronización persistente ni publicación automática. Ver contrato de Oficina; primera ejecución de este flujo pendiente.
