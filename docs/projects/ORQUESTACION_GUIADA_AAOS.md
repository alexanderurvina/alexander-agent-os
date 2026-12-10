# AAOS · recuperación y enrutamiento

## Uso local

Desde el repositorio:

```powershell
python tools/aaos_graph.py route "Explícame SQL aplicado a mis objetivos profesionales"
python tools/aaos_graph.py query "Nike" --expected 2026-12-10.1 --budget 2400
python tools/aaos_graph.py path "Tectra" --to "Excel"
```

El adaptador consulta graph.json y AFIRMACIONES.json tras comparar sus SHA-256 con el manifiesto. La capa de capacidades versionada AAOS-ROUTE-1 describe las relaciones de intención, agente, herramientas y entregables. La recuperación por vecindad limita profundidad, caracteres y relaciones, mantiene juntos los lados de una discrepancia y devuelve versión, evidencia y vigencia. Una revisión esperada distinta detiene esa lectura. El resultado es una propuesta y no registra tareas ni llama al dispatcher.

## Projects y OpenClaw

La política común AAOS-ROUTE-1 está guardada en ChatGPT Dirección y Creación y Claude Operaciones. Ambos pueden usar el extracto de Drive previamente aprobado. El índice estructurado quedó preparado solo localmente. Para publicarlo, usar un Sheet privado independiente del estado operativo, dentro de la subcarpeta privada de memoria. Importar en RAW las tres tablas generadas por:

```powershell
python tools/aaos_export_index.py <carpeta-candidata-local>
```

La proyección contiene 4 entidades, 7 relaciones de la lista permitida y 12 reglas de capacidad. Tras la aprobación, cotejar permisos y ubicar el manifiesto/revisión en Indice. Cada Project lee Indice!A2:C5 y solo el bloque de Relaciones que corresponda, más la fila de Capacidades pertinente. Para ampliar vocabulario o cobertura, generar otra versión saneada. La primera prueba de consulta dinámica debe leer el bloque y usarlo para justificar ruta, sin usar memoria conversacional. No publicar graph.json ni compartir con otros lectores.

El endpoint local AAOS usa solo stdio y expone aaos_graph_route. Prueba independiente pasó initialize, listado, consulta con evidencia y rechazo de presupuesto inválido. OpenClaw requiere un runtime/modelo autenticado para interpretar y responder consultas; no asume las conexiones de los Projects ni de Composio. La instalación local está aislada bajo Documents/Codex/Alexander-Agent-OS/openclaw-runtime. Usar ese estado, sin servicio persistente, canales externos ni exposición HTTP. [MCP de OpenClaw](https://docs.openclaw.ai/tools/mcp) · [Autenticación oficial de Codex](https://docs.openclaw.ai/providers/openai/runtimes)

## Actualización controlada

1. Registrar propuesta, fuente, fecha, tipo y vigencia. Comprobar autorización y mantenimiento de la fuente original.
2. Cotejar alias y deduplicar por entidad, relación y objeto; conservar ambas afirmaciones con procedencia si existe una contradicción.
3. QA valida evidencia y alcance. El titular aprueba cambios que afecten contenido personal o su publicación.
4. Actualizar la fuente y reconstruir en una nueva carpeta versionada. Verificar el manifiesto y el grafo y conservar las revisiones anteriores.
5. Reexportar solo la lista autorizada, verificar revisión y permisos del destino privado y comprobar recuperación por rango. Mantener pausa, QA y estado operativo en sus sistemas existentes.

## Alcance de la aceptación

Pasaron las diez solicitudes sintéticas de clasificación y enrutamiento, más ruta Tectra → Excel. La tarea ficticia A03 produjo una propuesta con aprobación pendiente y no se registró. El caso Estado identificó la herramienta propuesta y no consultó filas. Se comprobó Graphify 0.9.129 query/path/explain con el grafo contextual. El servidor MCP nativo reportó dependencia mcp ausente en ese runtime; el endpoint AAOS usa stdio independiente. No hubo llamadas externas en esas diez pruebas ni se volvió a ejecutar AAOS-GPT-02.
