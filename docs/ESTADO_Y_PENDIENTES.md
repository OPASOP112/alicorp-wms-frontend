# Estado y pendientes de esta copia

Corte: 24 de noviembre de 2026. Proyecto académico Angular 22 conectado por API a Spring Boot; SQL Server pertenece al backend. La entrega es código fuente y configuración de desarrollo, no un instalador autónomo ni una entrega final al 100 %.

## Funcionalidad existente

- Login, cierre/revocación, roles, guardas y autorización del servidor; sesión en memoria, recargar pide iniciar sesión.
- Catálogos de clientes/productos/usuarios/camiones con consultas, edición y desactivación según permisos.
- Crear/reanudar/confirmar borradores, reservar stock desde servidor y asignar/reasignar picking pendiente.
- Picking, consolidación y carga admiten confirmación manual mediante sus endpoints existentes; el servidor persiste cantidades/cargas y aplica sus validaciones. Esto no demuestra lectura física de etiquetas.
- Empaquetado, etiquetas consultables e impresión del navegador.
- Capacidad/asignación de camión, ruta manual, carga, salida, consulta y descarga de guía académica PDF.
- Entrega total/rechazada, GPS opcional, conductor histórico y retorno condicionado del camión.
- Productividad/auditoría con exportación CSV; avisos cada 15 segundos en alcance académico acordado.
- Servicios por caso de uso, 46 DTO tipados. API y base de datos no vienen en este paquete.

La copia antigua de TruckAssignment con imports rotos fue retirada antes de preparar esta entrega. La implementación correcta está en operaciones/asignar-camion. No volver a crear otra copia de esa clase en features/asignacion-camion.

## Pendientes conocidos, por bloques

1. Integridad: exigir ubicación completa y validar conflicto de rutas/turnos de camión. Reproducir el riesgo de reintento de pedido nuevo tras perder la respuesta; todavía no es un fallo observado de duplicación.
2. Trazabilidad: auditar intentos de escaneo incorrectos, bloqueos por discrepancia y solicitudes de impresión/reimpresión; incluir fecha/hora en etiquetas.
3. Picking: mostrar disponibilidad/carga del operario y opciones de incidencia; informar diferencia exacta en consolidación.
4. Pantallas: intentos restantes de login, prevalidación de duplicados, creador/fecha visibles, datos del cliente, imágenes de producto, columnas y paginación de selectores, orden del manifiesto y cinco motivos de rechazo.
5. Reportes: PDF mensual de productividad. El CSV y la guía PDF de despacho ya existen.
6. Pruebas/operación: prueba integrada con backend y SQL Server usando pedidos de prueba; GPS e impresión físicos, accesibilidad completa, carga/concurrencia/SLA, respaldos automáticos, restauración aislada, zona horaria de generación y Docker del conjunto. Las operaciones manuales no requieren cámara.

El censo previo del informe original identificó 20 RNF con brechas y 6 parciales; no equivale a un porcentaje global ni a 122 pruebas E2E ejecutadas. Los documentos 01–04 conservan inventarios históricos; consultar contratos backend y esta continuidad para el estado posterior. No se asigna un porcentaje global: este archivo no define una rúbrica que permita calcularlo sin inventar criterios.

## Actualización 24/11/2026 — Confirmaciones manuales y presentación de acciones

- CU-004 / Operario de Picking: confirmar las unidades pendientes usa `POST /api/picking/tareas/{id}/escanear`, enviando el GTIN de la tarea, unidades pendientes y cantidad esperada. La respuesta del servidor actualiza el progreso; el backend valida identidad del producto, límite solicitado, estado y acceso a la tarea, y registra auditoría manual. No se descuenta stock nuevamente.
- CU-005 / Operario de Consolidación: seleccionar producto y cantidad llama a `POST /api/consolidacion/{id}/escanear`. Se limita la cantidad pendiente en frontend y backend; el empaquetado continúa bloqueado hasta que el servidor confirme todas las cantidades.
- CU-007 / Operario de Despacho: seleccionar un bulto del manifiesto llama a `POST /api/despacho/camiones/{id}/cargar`; la API comprueba asignación al camión y que siga pendiente. La UI no depende de cámara ni simula persistencia.
- CU-001 / usuarios autenticados: la confirmación de cierre se despliega junto a «Cerrar sesión»; se agruparon visualmente acciones de picking, consolidación, asignación, salida/guía, entrega/GPS y planificación de paradas, con adaptación a pantallas angostas.
- Verificación automatizada: Angular **362/362 pruebas en 39 archivos**; build de producción correcto; 3 clases Java enfocadas (picking, consolidación, carga) pasaron, **20 pruebas en total**. No se ejecutó una prueba E2E con backend y SQL Server activos ni se modificaron endpoints, DTO o reglas funcionales.
- Pendiente priorizado: ejecutar una prueba integrada con pedidos/bultos de prueba; el pronóstico con regresión lineal ya se implementó (ver actualización 26/11/2026).
- Nota de entorno: durante el build de Angular, `dist/alicorp-wms/browser/favicon.ico` se movió a la Papelera de reciclaje. Para recuperarlo, abrir la Papelera de reciclaje de Windows, localizar el archivo y elegir **Restaurar**.

## Actualización 26/11/2026 — Pronóstico de demanda (machine learning)

- Nueva funcionalidad de analítica: **Pronóstico de demanda** por producto con **regresión lineal** (mínimos cuadrados). Backend nuevo expuesto en `GET /api/reportes/pronostico?idProducto&horizonte` (ADMINISTRADOR / ENCARGADO_DE_ALMACEN); reutiliza la demanda real de `detalle_orden` (órdenes no borrador) agrupada por semana ISO en una ventana de 12 semanas, y reporta MAE/RMSE/R² sobre el histórico. No se creó tabla ni endpoint de escritura.
- Frontend: nueva página en el grupo **Reportes** con gráfico SVG propio (sin librerías nuevas), KPIs y export CSV; se integró sin modificar pantallas existentes.
- Verificación: build Angular **OK**; suite frontend **378/378 en 40 archivos**; prueba Java enfocada `RegresionLinealTest` **exit 0**.
- Pendiente: cargar pedidos confirmados (`orden`/`detalle_orden`) repartidos por semana; `schema.sql` no los siembra. Sin datos la página informa «Datos insuficientes».

## Corrección 24/11/2026 — Asignación de camión no mostraba la flota disponible

- **Causa:** en `operaciones/asignar-camion/truck-assignment.ts` el filtro de la lista exigía `estado === 'Disponible' && idConductor !== null`. Eso ocultaba camiones disponibles sin conductor asignado, aunque el backend ya valida el conductor al guardar (`DespachoService.asignarCamion` → `validarConductor`, mensaje «El camión requiere un chofer de reparto activo»).
- **Cambio:** el selector muestra ahora todos los camiones con estado `Disponible` (sin exigir conductor en el frontend). El label de cada opción indica «Sin conductor» cuando `nombreConductor` es null, para que el operario sepa antes de confirmar. Si se elige un camión sin conductor válido, el backend rechaza la asignación y el frontend muestra el error textual.
- **Verificación:** build de producción correcto y **362/362 pruebas en 39 archivos** (se actualizó `workflow-validation.spec.ts`: el caso pasó a llamarse «ofrece sólo camiones disponibles» y espera los ids `[3, 5]`). No se modificaron endpoints, DTO ni reglas del backend.

## Decisiones que se deben conservar

- La reserva ocurre al confirmar la orden, no otra vez al escanear. Conciliar la diferencia con el Word antes de cambiar reglas.
- Entrega parcial y devolución de stock no están habilitadas. Rechazo bloquea retorno; no repone inventario automáticamente.
- Retorno exige todas las entregas totales. Conservar conductor histórico de cada asignación.
- Avisos cada 15 segundos aceptados; no sustituirlos por sockets sin acuerdo. Precisar los demás umbrales de stock/estado del documento.
- Confirmar significado del reconocimiento de alertas antes de crear un acuse independiente; actualmente son avisos del trabajo pendiente.
- Mantener arquitectura por CU, permisos en backend y formularios tipados. No añadir endpoints/DTO supuestos.

## Verificación y límites

Antes del empaquetado, el proyecto de origen compiló y aprobó 356 pruebas en 38 archivos. Se comprobó arranque Angular y recursos por HTTP. La revisión E2E anterior fue híbrida UI/API/SQL: las capturas de códigos se enviaron por API; no certificó cámara, GPS ni impresora reales. El resumen de validación de la copia indica por separado las comprobaciones de esta entrega.

Los informes internos con cuentas de prueba, identificadores de pedidos, capturas, rutas personales y logs se excluyeron de esta copia. Este documento conserva el estado útil para colaborar sin redistribuir esos datos.
