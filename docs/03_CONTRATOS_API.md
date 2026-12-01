> Documento inicial/histórico. Sus menciones a 27 endpoints y APIs pendientes no describen todos los cambios posteriores. Para el estado de esta copia, leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md). Los contratos actuales se contrastan con el backend del equipo.

# ALICORP WMS — INVENTARIO DE CONTRATOS API PARA ANGULAR

**Origen:** `backend.zip` → controladores Java, DTO y `SecurityConfig`. Esta lista se refiere a endpoints declarados en el código. No es prueba HTTP real. **Base de desarrollo revisada:** `http://localhost:9090`, con proxy Angular recomendado para acceder por `/api`. **Autenticación:** Bearer JWT para todo salvo login. No hay PUT, PATCH ni DELETE en los 12 controladores revisados.

## 1. Inventario exhaustivo de 27 rutas HTTP

| Nº | Verbo | Ruta de servidor | Acceso declarado en controlador | DTO / finalidad de IU |
|---|---|---|---|---|
| 01 | POST | `/api/auth/login` | Público vía SecurityConfig | AuthRequestDTO → AuthResponseDTO |
| 02 | POST | `/api/auth/logout` | Autenticado vía regla global | Revocar sesión; respuesta mensaje |
| 03 | GET | `/api/camiones` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN, OPERARIO_DE_DESPACHO | CamionResponseDTO[] |
| 04 | POST | `/api/camiones` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | CamionRequestDTO → CamionResponseDTO |
| 05 | POST | `/api/clientes` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS, ENCARGADO_DE_ALMACEN | ClienteDTO → ClienteResponseDTO |
| 06 | GET | `/api/clientes` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS, ENCARGADO_DE_ALMACEN | ClienteResponseDTO[] |
| 07 | GET | `/api/clientes/{id}` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS, ENCARGADO_DE_ALMACEN | ClienteResponseDTO |
| 08 | POST | `/api/consolidacion/{id}/empaquetar` | ADMINISTRADOR, OPERARIO_DE_CONSOLIDACION | BultoConsolidadoRequestDTO? → BultoConsolidadoResponseDTO |
| 09 | POST | `/api/despacho/asignar-camion` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | AsignacionCamionRequestDTO → AsignacionCamionResponseDTO |
| 10 | POST | `/api/despacho/{id}/salida` | ADMINISTRADOR, OPERARIO_DE_DESPACHO | GuiaRemisionResponseDTO |
| 11 | POST | `/api/entrega/{id}/confirmar` | ADMINISTRADOR, CHOFER_DE_REPARTO | EntregaConfirmacionRequestDTO → EntregaResponseDTO |
| 12 | GET | `/api/auditoria` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | LogAuditoriaResponseDTO[] |
| 13 | POST | `/api/ordenes` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS | OrdenRequestDTO → OrdenResponseDTO |
| 14 | POST | `/api/ordenes/borrador` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS | OrdenRequestDTO → OrdenResponseDTO |
| 15 | POST | `/api/ordenes/{id}/asignar-picking` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | AsignacionPickingRequestDTO → AsignacionPickingResponseDTO |
| 16 | GET | `/api/ordenes` | ADMINISTRADOR + seis roles de negocio | OrdenResponseDTO[] |
| 17 | GET | `/api/ordenes/{id}` | ADMINISTRADOR + seis roles de negocio | OrdenResponseDTO |
| 18 | GET | `/api/picking/tareas` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN, OPERARIO_DE_PICKING | ListaRecoleccionResponseDTO[] |
| 19 | POST | `/api/picking/tareas/{id}/finalizar` | ADMINISTRADOR, OPERARIO_DE_PICKING | ListaRecoleccionResponseDTO |
| 20 | POST | `/api/picking/tareas/{id}/incidencia` | ADMINISTRADOR, OPERARIO_DE_PICKING | IncidenciaRequestDTO → IncidenciaResponseDTO |
| 21 | POST | `/api/productos` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | ProductoDTO → ProductoResponseDTO |
| 22 | GET | `/api/productos` | ADMINISTRADOR, REPRESENTANTE_DE_VENTAS, ENCARGADO_DE_ALMACEN, OPERARIO_DE_PICKING, OPERARIO_DE_CONSOLIDACION, OPERARIO_DE_DESPACHO | ProductoResponseDTO[] |
| 23 | GET | `/api/productos/{id}` | mismo acceso que GET productos | ProductoResponseDTO |
| 24 | GET | `/api/reportes/productividad` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | ReporteProductividadResponseDTO[] |
| 25 | POST | `/api/usuarios` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | UsuarioRequestDTO → UsuarioResponseDTO |
| 26 | GET | `/api/usuarios` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | UsuarioResponseDTO[] |
| 27 | GET | `/api/usuarios/{id}` | ADMINISTRADOR, ENCARGADO_DE_ALMACEN | UsuarioResponseDTO |

**NOTA:** para `GET /api/ordenes` los roles exactos son `ADMINISTRADOR`, `REPRESENTANTE_DE_VENTAS`, `ENCARGADO_DE_ALMACEN`, `OPERARIO_DE_PICKING`, `OPERARIO_DE_CONSOLIDACION`, `OPERARIO_DE_DESPACHO` y `CHOFER_DE_REPARTO`. Para endpoints de autenticación sin `@PreAuthorize`, `SecurityConfig` deja público `/login` pero exige autenticación para `/logout`.

## 2. Requests obligatorios o relevantes (nombres Java exactos)

| Operación | Campos request declarados por DTO | Notas de contrato |
|---|---|---|
| Login | `username`, `password` | Token/username/rol al tener éxito |
| Crear orden / borrador | `idCliente`, `idUsuarioVentas`, `prioridad`, `observaciones`, `detalles` | `idUsuarioVentas` anotado `@NotNull`; revisar con backend |
| Detalle de orden | `idProducto`, `cantidad` (DTO también admite `producto` anidado) | Identificar producto por ID; cantidad positiva |
| Asignar picking | `idOperarioPicking` | Operario de listado usuarios; validar permisos y disponibilidad |
| Incidencia picking | `idOrden`, `etapa`, `tipoIncidenciaGeneral`, `descripcion`, `observaciones`, `detalles` | `detalles`: `idProducto`, `tipoIncidencia`, `descripcionDetalle`; no enviar datos ficticios |
| Empaquetar | `pesoTotal`, `observaciones` | Body opcional según controlador |
| Crear camión | `placa`, `marca`, `modelo`, `capacidadMaximaKg`, `capacidadMaximaBultos`, `idConductor` | Sólo campos soportados por DTO |
| Asignar camión | `idCamion`, `turno`, `ruta`, `observaciones`, `ordenesIds` | Lista de IDs de orden |
| Confirmar entrega | `tipo`, `dniReceptor`, `nombreReceptor`, `ubicacionGps`, `motivoNoEntrega`, `descripcionNoEntrega`, `firmaDigital` | Acordar catálogo de valores de `tipo` |
| Crear usuario | `nombre`, `apellido`, `dni`, `email`, `username`, `password`, `rol` | Sin endpoint editar/borrar usuario |
| Reportes GET | query `idOperario`, `fechaInicio`, `fechaFin` | Parámetros opcionales, fechas ISO (`yyyy-MM-dd`) |

Para cliente y producto, derivar validaciones directamente de `ClienteDTO` y `ProductoDTO` durante implementación, sin añadir columnas supuestas. Los DTO response no deben confundirse con los de request.

## 3. Response DTO: datos que puede mostrar Angular

| Response | Campos destacados | Impacto de interfaz |
|---|---|---|
| `AuthResponseDTO` | `token`, `username`, `rol` | NO `idUsuario`: bloqueo en creación orden |
| `OrdenResponseDTO` | `idOrden`, `numeroOrden`, `idCliente`, `razonSocialCliente`, `nombreCliente`, `idUsuarioVentas`, `montoTotal`, `estado`, `prioridad`, `observaciones`, fechas, `detalles` | tabla, detalle y confirmación |
| `ProductoResponseDTO` | `idProducto`, `codigoGtin`, `nombre`, `categoria`, `precio`, `stockMinimo`, `stockDisponible`, `estadoStock`, `ubicacionPasillo`, `ubicacionEstante`, `ubicacionNivel` | catálogo, semáforo de stock, picking |
| `ClienteResponseDTO` | `idCliente`, `ruc`, `dni`, `razonSocial`, `nombre`, `apellido`, `distrito`, `direccion`, `telefono` | buscador y resumen |
| `ListaRecoleccionResponseDTO` | `idLista`, `idAsignacion`, `idOrden`, `numeroOrden`, `idProducto`, `nombreProducto`, `codigoGtin`, `cantidadSolicitada`, `cantidadRecolectada`, ubicación, `estado`, fechas | detalle de ítem picking |
| `UsuarioResponseDTO` | `idUsuario`, `nombre`, `apellido`, `dni`, `email`, `username`, `rol`, `estado`, `fechaCreacion`, `ultimoAcceso` | selección de operario y alta |
| `BultoConsolidadoResponseDTO` | `idBulto`, `idOrden`, `codigoBulto`, `codigoBarrasBase64`, `cantidadTotalProductos`, `pesoTotal`, `estado`, `fechaConsolidacion` | etiqueta/barcode preview |
| `GuiaRemisionResponseDTO` | `idGrr`, `numeroGrr`, `codigoUnicoVerificacion`, fechas, camión/conductor, destino, `rutaPdf`, `estado` | información de guía; ruta no es descarga |
| `EntregaResponseDTO` | `idEntrega`, `idRuta`, `idRepartidor`, `tipo`, `dniReceptor`, `fechaEntrega`, `ubicacionGps`, motivo y `estado` | comprobante de entrega |
| `ReporteProductividadResponseDTO` | `idOperario`, `nombreOperario`, `fechaInicio`, `fechaFin`, `pedidosCompletados`, `tiempoPromedioPorPedido`, `incidenciasRegistradas`, `productosRecolectados` | tabla KPI |
| `LogAuditoriaResponseDTO` | `idLog`, `idUsuario`, `accion`, `entidadAfectada`, `idEntidad`, `estadoAnterior`, `estadoNuevo`, `fechaHora`, IP, dispositivo, observaciones | auditoría |

## 4. Estándares de integración que debe observar Codex

1. Toda URL HTTP se define en servicios/adaptadores de feature; componentes de IU no contienen URLs o `fetch` dispersos.
2. Usar **exactamente** los nombres de request/response DTO declarados, sin inventar propiedades, salvo modelos de presentación derivados y documentados.
3. `idOrden` no equivale a `idLista`. La acción finalizar picking recibe ID de lista, mientras que empaquetar y salida reciben ID de orden.
4. Las respuestas `GET` son arreglos o un objeto, no páginas de resultados con `content`, `items`, `totalPages` (no existe contrato paginado actual).
5. No incluir acciones CRUD de editar/eliminar hasta que la API las soporte.
6. Actualizar consultas después de cada mutación exitosa; no fingir reserva/entrega aplicando modificaciones sólo locales.
7. Decidir y documentar normalización de roles (cadena de display vs autoridad) antes de escribir guards.
8. Obtener 400/401/403/404/423/5xx desde las respuestas reales y observar el `GlobalExceptionHandler`, sin dar por hecho que todas vienen con la misma estructura JSON.
9. Probar los endpoints reales con Postman/Swagger **sin almacenar credenciales personales en el repositorio**.
10. Si un caso de uso exige endpoint faltante, reportar incidencia y construir sólo componentes de presentación etiquetados pendientes, nunca conectar un endpoint inventado.

## Correcciones autorizadas 31/10/2026 — despliegue pendiente de verificar
POST usuarios aplica política de roles por actor; GET reportes/productividad usa métricas por operario/periodo y sin operario consulta históricos contenidos en el intervalo. Payloads y URLs se conservan. Detalles y límites en 11_INCREMENTO_HACIA_80.md. Las descripciones antiguas de métricas constantes se refieren a la versión anterior y a sus históricos.

## Actualización autorizada 01/11/2026 — CU006/CU007
Sin nuevos endpoints/DTO. POST asignar-camion valida capacidad acumulada (peso de bultos y número de bultos), conductor activo/rol CHOFER_DE_REPARTO, estado Disponible y órdenes listas sin duplicados ni asignaciones previas. Rechazos de negocio400.
POST /api/despacho/{id}/salida exige asignación única y reserva suficiente; bloquea camión/orden/inventario dentro de transacción. Segunda salida devuelve400; roles autorizados ADMINISTRADOR/OPERARIO_DE_DESPACHO, otros403. Devuelve GRR del camión asignado; rutaPdf sigue siendo archivo del servidor sin descarga web. RF29/RF33 con evidencia real, RF34 parcial. Consulta docs/13_EVIDENCIA_HITO_90.md para pruebas y limitaciones. Reparto permanece suspendido.

## Contrato autorizado y verificado — 01/11/2026, hito95
GET /api/despacho/{id}/guia devuelve GuiaRemisionResponseDTO existente, rutaPdf=null;404 si no existe. GET /api/despacho/{id}/guia/pdf devuelve application/pdf attachment, no-store,nosniff. ADMINISTRADOR/ENCARGADO_DE_ALMACEN/OPERARIO_DE_DESPACHO autorizados; CHOFER_DE_REPARTO requiere pertenencia del pedido y conductor de guía. Otrosroles403; anónimo403 en instancia actual. No se cambió confirmación de reparto. PDFnuevo académico, fallo impide confirmar salida; archivosprevios no se sobrescriben. RF34 habilitado consulta/descarga; RF38 descarga disponible sin visor embebido ni validación en móvil físico. Evidencia y límites en docs/14_EVIDENCIA_HITO_95.md. Estos dosGET amplían el inventario anterior de27 endpoints a29.


## Actualización09/11/2026 — CU002 borradores
La brechaB08 se implementó mediante PUT /api/ordenes/{id}/borrador y POST /api/ordenes/{id}/confirmar, ambos OrdenRequestDTO → OrdenResponseDTO, ADMINISTRADOR/REPRESENTANTE_DE_VENTAS sólo propietario. GETdetalle existente recupera. Guardado sin reserva; confirmación atómica con reserva única/auditoría. Angular ruta /ventas/pedidos/:id/editar. Pruebas y límites en docs/18_BORRADORES_IMPLEMENTADOS.md. La afirmación inicial de ausencia de PUT y reanudación queda sustituida para este flujo. Backend9090 requiere reinicio; integración real se hizo en9091.


09/11/2026: GET /api/consolidacion/{id}/bultos implementado. BultoConsolidadoResponseDTO[] con barcode. ADMINISTRADOR/OPERARIO_DE_CONSOLIDACION. Sololectura,404ordeninexistente,[]sinbultos. Ver doc21.


09/11/2026: GET /api/ordenes/{id}/asignacion-picking yPOST /api/ordenes/{id}/reasignar-picking implementados. ADMINISTRADOR/ENCARGADO_DE_ALMACEN; DTOsexistentes AsignacionPickingRequestDTO→AsignacionPickingResponseDTO; pendienteúnicamente, sinstock, auditado. Verdoc22. ExportacionesCSV son locales sobreconsultas existentes, no se añadieron endpointsCSV.


09/11/2026: PUT /api/clientes/{id} yPOST /api/clientes/{id}/desactivar implementados, rolesdealta. PUTClienteDTO→ClienteResponseDTO,desactivar sinbody relevante→ClienteResponseDTO. ClienteResponseDTOamplíareferencia. No harddelete. Verdoc23parareglas/pruebas/límites.


09–10/11/2026: POST/picking/tareas/{id}/escanear yGET/picking/incidencias/pendientes yPOST/picking/incidencias/{id}/resolver implementados. Verdoc25. DosDTOrequestnuevos,32auditados/errors0. Escaneopickingahorapersistido; consolidación/cargasiguenpendientes.


10/11/2026: verificaciónconsolidación y cargacamión implementadas, GET/POST de26,36DTOauditados. Empaquetado/salidabloqueanincompletos. Aplicarmigración026antesdesplegar.


10/11/2026: PUT/productos/{id},POST/productos/{id}/desactivar implementadosparaadmin/almacén; protegenreservas, noajustanstock. ProductoResponseDTOdevuelvepeso. Ver27.


10/11/2026: mantenimiento usuarios y camiones implementado según28. PUT /api/usuarios/{id} UsuarioUpdateDTO→UsuarioResponseDTO; POST /api/usuarios/{id}/desactivar→UsuarioResponseDTO. PUT /api/camiones/{id} CamionRequestDTO→CamionResponseDTO; POST /api/camiones/{id}/desactivar→CamionResponseDTO. Admin/almacén con política de roles y dependencias.


10/11/2026: avisos y rutas implementados según29. GET/api/notificaciones;GET/api/reparto/paradas;GET/api/reparto/camiones/{id}/pedidos-planificables;POST/api/reparto/rutas. DTO41auditados. Migración029adicional requerida.


10/11/2026:GET/api/clientes/pagina,/productos/pagina,/usuarios/pagina,/camiones/pagina; mismosrolesdeconsulta, cuatroDTOdepágina,45DTOauditados. Ver30.


10/11/2026: POST/api/camiones/{id}/retorno RetornoCamionRequestDTO→CamionResponseDTO;admin/almacén;exigeTotalyEntregado,observación,repeticiónbloqueada,stocksin cambios.46DTOauditados. Migración034 conserva identidad histórica. Ver34.
