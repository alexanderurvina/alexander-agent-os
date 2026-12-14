# Alexander Agent OS (AAOS)

> **V1.0 · piloto de Oficina Ejecutiva · 14–20 dic 2026 (CDMX)**  
> **Configurado y habilitado:** A01 dirige la operación. **Validado:** conexión de lectura/escritura de A01 y congelamiento de OpenClaw. **Pendiente:** primer ciclo completo, escritura recurrente de A02–A04 y verificación de las propuestas de memoria.

AAOS es una oficina personal de agentes de IA, orientada a transformar prioridades del titular en resultados útiles para carrera, aprendizaje, portafolio y desarrollo comercial. Alexander conserva la dirección estratégica (CEO), las aprobaciones y el control de riesgo; los agentes ejecutan trabajo acotado, no administran al titular.

**Principio:** el indicador de éxito no son las conversaciones, tokens consumidos ni automatizaciones creadas, sino los entregables verificables que permiten tomar una decisión o avanzar un proyecto.

## Empieza aquí

| Necesidad | Acceso |
| --- | --- |
| Dar instrucciones y ver el resultado consolidado | [Oficina Ejecutiva: panel CEO](docs/projects/OFICINA_EJECUTIVA_AAOS.md#1-accesos-privados-y-fuentes-de-verdad) |
| Consultar cómo funciona la oficina | [Guía de uso V1.0](docs/projects/GUIA_USO_AAOS_V1.md) |
| Entender el jefe, asignaciones, presupuesto y QA | [Contrato operativo de Oficina Ejecutiva](docs/projects/OFICINA_EJECUTIVA_AAOS.md) |
| Recuperar memoria y versiones | [Continuidad de memoria](docs/projects/CONTINUIDAD_MEMORIA_Y_PREFLIGHT.md) |
| Ver qué está probado y qué falta | [Checkpoint canónico](CHECKPOINT_IMPLEMENTACION.md) |
| Entender las decisiones | [Registro ADR](docs/04_REGISTRO_DECISIONES.md) · [Proceso creativo](docs/PROCESO_CREATIVO.md) |

## 1. La oficina: de la decisión al resultado

```mermaid
flowchart TD
    CEO["CEO · Alexander<br/>Mandato, prioridades y aprobación"]
    A01["A01 · Jefe de Operaciones<br/>Planifica, asigna, revisa"]
    WORK[("Oficina Ejecutiva · TRABAJO<br/>Orden, presupuesto y evidencia")]
    A02["A02 · Carrera"]
    A03["A03 · Negocio"]
    A04["A04 · Aprendizaje"]
    A05["A05 · Técnico<br/>Bajo demanda"]
    QA["QA independiente<br/>Bajo demanda"]
    REPORT[("Oficina · REPORTES<br/>Un cierre diario")]
    DUET["Duet · distribución<br/>Sin investigar"]
    CEO -->|"Mandato"| A01
    A01 -->|"RUN / HOLD / SKIP"| WORK
    WORK --> A02 & A03 & A04
    A02 & A03 & A04 -->|"Resultado acotado"| WORK
    WORK -->|"Evidencia"| A01
    A01 -.->|"Encargo técnico aprobado"| A05
    A01 -.->|"Solicita QA si procede"| QA
    QA -.->|"Dictamen"| A01
    A01 --> REPORT --> DUET --> CEO
```

El plan y la evidencia viven en una hoja privada, no en conversaciones dispersas. Las plataformas pueden mantener historiales de sus ejecuciones; el CEO consulta el cierre en el panel **CEO** y la bandeja **REPORTES**.

## 2. Organigrama y ritmo de trabajo

Horarios en America/Mexico_City, durante el piloto autorizado.

| Rol | Superficie y modelo | Horario | Entrega / autoridad |
| --- | --- | --- | --- |
| **CEO** | Alexander | Cuando lo necesite | Define prioridades, aprueba acciones de riesgo y cambios de alcance. |
| **A01 — Jefe de Operaciones** | Claude · Sonnet 5.5 · Manual | Diario 20:30 | Revisa resultados, asigna el siguiente día, cierra un reporte; propone memoria si procede. |
| A02 — Carrera | Claude · Sonnet 5.5 · Manual | L–V 06:53 | Hasta 3 oportunidades nuevas que cumplan criterios; 0 válidas es un resultado permitido. |
| A03 — Negocio | Claude · Sonnet 5.5 · Manual | L/Mi/V 09:52 | Hasta 2 necesidades comerciales vigentes y verificadas. |
| A04 — Aprendizaje | ChatGPT · modelo del proveedor | L–V 18:00 (5 sesiones) | Una sesión aplicada, comprobable y con ejercicios. |
| A05 — Tecnología | Claude Code, Codex de respaldo | Bajo demanda | Implementación, pruebas y mantenimiento con autorización específica. |
| QA | ChatGPT / Codex | Bajo demanda | Revisión independiente de entregables críticos. |
| Duet | Claude Duet · modelo administrado | Diario 08:41 | Lee el informe cerrado de ayer; máx. 120 palabras, sin investigar. |

La revisión semanal anterior de A01 se pausó para evitar duplicidad. El cierre del 20 dic evalúa el piloto; las tareas no deben ejecutar trabajo nuevo después del día 20. Duet tiene instrucción de distribuir el cierre final el 21 y detenerse. La ejecución efectiva de ese cierre y pausa aún debe comprobarse.

### Recursos por complejidad

| Nivel | Recurso objetivo | Tokens objetivo | Máx. operaciones externas |
| --- | --- | ---: | ---: |
| 0 | Determinista / sin IA | 0 | 0 |
| 1 | Haiku / modelo ligero si disponible | 2,000 | 3 |
| 2 | Sonnet / ChatGPT estándar | 6,000 | 8 |
| 3 | Opus / razonamiento avanzado; escalamiento | 12,000 | 12 |

Son límites **de planificación**, no un límite duro de tokens del proveedor. Los agentes programados conservan el modelo configurado; A01 puede asignar un presupuesto menor o diferir una tarea que requiera otro modelo. No se permite comprar créditos ni cambiar modelo/permisos por iniciativa del agente. A04 tiene un máximo específico de cuatro operaciones externas; A01 debe incluir las operaciones de memoria dentro de sus ocho llamadas. Métricas reales no disponibles se registran como **NO MEDIDO**.

## 3. Tres capas que no se confunden

```mermaid
flowchart LR
    DRIVE[("Drive · conocimiento original<br/>Hechos, decisiones y políticas")]
    G[("Índice contextual privado<br/>Manifiesto y relaciones")]
    TECH[("Graphify técnico local<br/>Código saneado")]
    O[("Sheets · Oficina Ejecutiva<br/>Plan, entrega, QA, reporte")]
    S[("Sandbox · Apps Script<br/>Colas y pruebas aisladas")]
    P[("Propuestas PENDIENTE")]
    H["CEO + QA independiente"]
    T["A05 · revisión autorizada"]
    DRIVE -->|"Derivado versionado"| G
    G -.->|"Consulta selectiva"| O
    O -->|"Evidencia durable"| P
    P --> H --> T --> DRIVE
    T -.->|"Reconstruir y verificar"| G
    TECH -.->|"Verificar contra código"| T
    S -.->|"No es cola productiva"| T
```

- **Drive** es la memoria institucional y conserva documentos originales.
- **Oficina Ejecutiva** es la fuente operativa acotada del piloto: `CEO`, `CONTROL`, `TRABAJO`, `REPORTES`.
- **Índice relacional AAOS-CTX**: revisión vigente `2026-12-10.1`; 59 entidades, 64 afirmaciones, 128 filas relacionales, una contradicción.
- **Graphify técnico** local es distinto del contextual; no se publica el corpus técnico ni el personal automáticamente.
- **Apps Script y COLA_TAREAS** conservan su ámbito de sandbox. La Oficina no transforma una tarea de prueba en una operación productiva.
- **OpenClaw** se congela, sin desinstalar ni eliminar código, historial o configuración.

## 4. Estado y verificación

| Componente | Estado al 14 dic | Evidencia / límite |
| --- | --- | --- |
| Oficina privada | **Verificada** | Solo propietario; `CONTROL!B2=TRUE`, 21 filas de trabajo y siete filas de informe. |
| A01 como jefe diario | **Configurado y activo** | Sonnet 5.5, Manual, próximo cierre 20:30. |
| Canal A01 → Oficina | **PASS de preflight** | Recibo real en `REPORTES!M2`, 14:42 CDMX; cuatro llamadas y relectura independiente. NO es un cierre de negocio. |
| A02, A03 y A04 → Oficina | **Contratos actualizados** | Escrituras de sus próximas ejecuciones aún no verificadas. |
| Duet | **Configurado** | Una sola rutina de briefing; Seguimiento y Resumen matutino pausados. |
| Memoria evolutiva de A01 | **Contrato activo** | Máximo una propuesta por día, PENDIENTE, sin publicar revisiones; primera ejecución por confirmar. |
| Autoarranque OpenClaw | **Deshabilitado** | Tarea Windows existente, no eliminada. |
| Gateway OpenClaw | **Detenido** | `127.0.0.1:18789/readyz`: de `ready:true` a `ERR_CONNECTION_REFUSED`; lanzador SHA-256 igual. |
| Conectores individuales | **Pendiente técnico** | Restricción por instrucciones y aprobaciones; la lista por rutina no pudo reducirse y verificarse. |
| Cierre completo / impacto | **Pendiente** | Fila de informe 14 dic seguía PENDIENTE; ninguna aceptación de negocio nueva acreditada bajo el contrato de Oficina. |

## 5. Seguridad y gobernanza

- Pausa global `CONTROL_AAOS!B2`: debe leerse y constar `FALSE` antes de actuar. Si es TRUE, vacío o ilegible, detenerse.
- Pausa adicional de Oficina: `CONTROL!B2` debe ser TRUE; ID, fecha, estado y decisión RUN válidos antes de ejecutar.
- Trabajadores solo escriben su fila y columnas N:V; A01 escribe planificación D:M del siguiente día, revisión W:Z y su fila de informe B:M. La excepción de memoria se limita a una propuesta PENDIENTE.
- Gmail se limita a alertas de vacantes de LinkedIn, OCC y Computrabajo para A02, con remitente/asunto/fecha antes de recuperar contenido. No se leen otros correos.
- Las restricciones por prompt y filas **no son una ACL técnica** cuando varios conectores comparten el mismo propietario. Mantener permisos Manual; nunca omitir aprobaciones ni conceder acceso global para evitar preguntas.
- Sin postulaciones, contactos externos, publicaciones, pagos, otras escrituras productivas, cambios de permisos o despliegues sin aprobación específica.
- Ante una escritura incierta se verifica el efecto antes de reintentar; nada de reintentos ciegos o duplicaciones.
- Los originales institucionales y las revisiones vigentes no se modifican automáticamente. A05 interviene con aprobación humana y QA.
- No guardar credenciales, tokens ni contenidos sensibles en Git.

## 6. Estructura del repositorio

```text
alexander-agent-os/
├── README.md                         # mapa y estado actual
├── CHECKPOINT_IMPLEMENTACION.md      # relevo canónico + historial
├── AGENTS.md / CLAUDE.md              # instrucciones de ingeniería
├── docs/
│   ├── 04_REGISTRO_DECISIONES.md      # ADR
│   ├── 03_MANUAL_RECUPERACION.md      # contingencias
│   ├── 05_GRAPHIFY_LOCAL.md           # grafo técnico aislado
│   └── projects/
│       ├── OFICINA_EJECUTIVA_AAOS.md  # contrato vigente
│       ├── GUIA_USO_AAOS_V1.md
│       ├── CHIEF_OF_STAFF_Y_RELEVO.md
│       └── CONTINUIDAD_MEMORIA_Y_PREFLIGHT.md
├── apps_script/                      # núcleo determinista aislado
├── sandbox_tools/                    # utilidades de ensayos
├── schemas/                          # contratos JSON
├── tests/                            # regresión JS/Python
└── tools/                            # grafo, memoria, preflight y OpenClaw
```

El piloto es una reorganización de la configuración y operación en la nube. No requiere un nuevo servidor ni una modificación del dispatcher. El trabajo del 14 dic no transforma los componentes históricos en producción ni demuestra que todas las rutinas hayan escrito con éxito.

**Siguiente hito:** verificar el primer cierre de A01, la entrega de A04, el reporte de Duet y luego las escrituras de A02/A03. Medir aceptados, rechazos, bloqueos y consumo real. No ampliar infraestructura hasta que la operación genere valor.
