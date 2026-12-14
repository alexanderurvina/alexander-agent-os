# Graphify local

> Nota vigente 14 dic: este grafo técnico local es distinto de AAOS-CTX contextual. OpenClaw está congelado; las consultas locales solo bajo demanda y sin activar servicios. La Oficina Ejecutiva registra propuestas de memoria en índice privado, no dispara reconstrucción de Graphify. Cambios solo documentales no requieren reconstruir el grafo técnico. Ver [contrato operativo](projects/OFICINA_EJECUTIVA_AAOS.md).

Instalación probada con Python 3.13.17, uv 0.13.13 y graphifyy 0.9.129 en Windows. Usa un directorio de herramientas dedicado fuera del repositorio. Con uv disponible, fija UV_TOOL_DIR, UV_TOOL_BIN_DIR y UV_CACHE_DIR a subdirectorios de ese directorio y ejecuta:

```powershell
uv tool install graphifyy==0.9.129
graphify install --project --platform codex
```

Usa la ruta absoluta a graphify.exe si el directorio bin queda fuera de PATH. La instalación del proyecto genera el hook no-op graphify hook-check. Retira solo esa entrada del archivo .codex/hooks.json si ya hay otras entradas. La instalación actual retiró el archivo recién creado porque solo contenía esa entrada. Mantén AGENTS.md y usa el constructor aprobado para futuras actualizaciones.

## Construir y consultar

Descarga la dependencia estática del visor desde el URL fijado por el HTML generado, https://unpkg.com/vis-network@9.1.6/standalone/umd/vis-network.min.js. Guarda el archivo en el directorio de herramientas; el constructor valida su SHA-256 antes de incrustarlo.

```powershell
python tools/build_graphify.py <graphify.exe> <directorio-temporal-dedicado> --vis-network <vis-network-9.1.6.min.js>
graphify explain processQueueRow --graph graphify-out/graph.json
graphify path runDispatcherCycle updateTaskOutcomes --graph graphify-out/graph.json
```

Repite el primer comando para actualizar. Usa un directorio temporal nuevo para reconstrucción limpia; puedes agregar --force para la relectura de código. El constructor usa únicamente archivos rastreados .gs, .js y .py en apps_script, sandbox_tools y tests. La instantánea enmascara identificadores largos, correos y patrones de token y cambia .gs a .gs.js para el análisis JavaScript. Revisa manualmente archivos nuevos o sensibles antes de actualizar: el filtro por patrones no detecta cualquier dato privado. Los documentos y esquemas JSON permanecen fuera del corpus inicial. No ejecutes la extracción semántica sobre el repositorio original.

Los resultados locales están en graphify-out y quedan fuera de Git. El visor incorpora su biblioteca y una política CSP que deshabilita conexiones y recursos remotos. Usa el grafo como índice; vuelve al archivo .gs original para comprobar las reglas de negocio o el estado operativo.

## Desinstalar

Retira la sección de Graphify de AGENTS.md y la skill de proyecto .codex/skills/graphify que instaló el comando. Conserva cualquier otra configuración de Codex. Con las mismas variables UV_TOOL_DIR, UV_TOOL_BIN_DIR y UV_CACHE_DIR, ejecuta `uv tool uninstall graphifyy`. Las instantáneas y productos se pueden retirar por separado si ya no se necesitan.
