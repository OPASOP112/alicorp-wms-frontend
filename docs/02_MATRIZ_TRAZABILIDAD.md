> Documento inicial/histórico. Sus menciones a 27 endpoints y APIs pendientes no describen todos los cambios posteriores. Para el estado de esta copia, leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md). Los contratos actuales se contrastan con el backend del equipo.

> **Estado técnico actual (10/11/2026):** consultar 33_MATRIZ_RF_ACTUALIZADA.md y 32_ESTADO_REAL_Y_CONTINUIDAD.md. Las tablas iniciales siguientes son históricas.

> **Estado actual auditado09/11/2026:** consultar 24_AUDITORIA_RF_ACTUALIZADA.md. La matriz inicial de este archivo es histórica: borradores, reasignación, PDF y otros contratos fueron ampliados. La revisión actual cubre41/41RF; no certifica100% de implementación ni aceptación.

# ALICORP — TRAZABILIDAD: UML → INTERFAZ → COMPONENTE → API → PRUEBA

**Evidencia:** especificaciones CU-001 a CU-010, RF-01 a RF-41 y bocetos del informe de Diseño y Arquitectura (figuras 31 a 36); controladores y DTO del backend Java. Esta matriz distingue **exigido por requisito**, **soportado por API** y **pendiente**. Las rutas de IU son propuestas, no código de servidor.

## 1. Matriz de interfaz por caso de uso

| CU | Actor | IU / ruta principal | Controles, interacciones y componentes previstos | API comprobada en código | Estado de implementación de requisito |
|---|---|---|---|---|---|
| CU-001 Gestionar sesión | Todos | IU-001 `/login` + shell | usuario, password, visibilidad, Iniciar, Cerrar, mensajes 401/423, roles | POST login/logout | Contrato declarado; faltan E2E, caducidad/inactividad |
| CU-002 Registrar orden de pedido | Ventas | IU-002 `/ventas/pedidos/nuevo` | buscador cliente, selector productos, cantidad, stock, totales, vista previa, Confirmar, Guardar borrador | GET clientes/productos; POST órdenes/borrador; GET orden | Crear disponible; reanudar borrador y resolución id vendedor pendientes |
| CU-003 Asignar picking | Almacén | IU-003 `/almacen/asignaciones` | cola, detalle, selector operario, confirmar asignación, notificación; reasignar pendiente | GET orden/usuarios; POST asignar-picking | Asignación simple; carga, reasignación y realtime pendientes |
| CU-004 Ejecutar picking | Picking | IU-004 `/picking/tareas/:id` | tarjeta tarea, ubicación, incidencia, Finalizar; lector pendiente | GET tareas; POST incidencia/finalizar | Escaneo válido no persistido y finalizar sin validación |
| CU-005 Consolidar pedido | Consolidación | IU-005 `/consolidacion/ordenes/:id` | lista, revisión cantidades, bulto, etiqueta e imprimir | GET orden; POST empaquetar | Empaquetado simple; validación escaneada e impresión real pendientes |
| CU-006 Asignar camión | Almacén | IU-006 `/almacen/asignacion-camion` | camión, órdenes, turno/ruta, confirmación | GET/POST camiones; POST asignar-camion | API presente; reglas de capacidad y duplicados por comprobar |
| CU-007 Despachar pedido | Despacho | IU-007 `/despacho/ordenes/:id` | carga, guía, Confirmar salida; scanner y descargar PDF pendientes | GET orden/camiones; POST salida | Validación bulto, PDF y deducción definitiva ausentes |
| CU-008 Confirmar entrega | Reparto | IU-008 `/reparto/entregas/:id` | detalle, tipo resultado, DNI receptor, motivo, GPS, Confirmar | GET órdenes; POST confirmar | API básica; ruta/propiedad y estados de no-entrega incompletos |
| CU-009 Reporte productividad | Almacén | IU-009 `/reportes/productividad` | filtros fecha/operario, indicadores, tabla, exportar pendiente | GET productividad | Resultados no totalmente consistentes con periodos/filtros; sin exportación |
| CU-010 Historial auditoría | Almacén | IU-010 `/auditoria` | tabla, filtros locales, detalle, exportar pendiente | GET auditoría | Lectura sí; filtros servidor/paginación/exportación no |

## 2. Matriz de los 41 requisitos funcionales

| RF | Exigencia resumida del informe | Interfaz / elemento | Apoyo API | Criterio mínimo de prueba |
|---|---|---|---|---|
| RF-01 | Login con usuario y contraseña | IU-001 LoginForm | POST `/api/auth/login` | ingreso válido e inválido |
| RF-02 | Cerrar sesión e invalidar token | Shell / LogoutDialog | POST `/api/auth/logout` | token revocado + redirección |
| RF-03 | Almacén registra usuarios/roles | Gestión de usuarios / UserForm | POST `/api/usuarios` | usuario persiste con rol |
| RF-04 | Restringir vistas/módulos por rol | Menú, AuthGuard, RoleGuard | `@PreAuthorize` | URL directa denegada a rol incorrecto |
| RF-05 | Registrar orden digital | IU-002 OrderForm | POST `/api/ordenes` | número y estado confirmados |
| RF-06 | Buscar clientes por RUC/DNI | IU-002 CustomerSearch | GET `/api/clientes` sin filtro dedicado | búsqueda local; búsqueda servidor pendiente |
| RF-07 | Elegir productos/cantidades | IU-002 ProductSelector + OrderLines | GET productos / POST orden | detalle se registra correctamente |
| RF-08 | Notificación almacén nueva orden | IU-003 NotificationPanel | GET órdenes; sin SSE/WS | polling auxiliar no equivale a notificación inmediata |
| RF-09 | Panel de órdenes confirmadas | IU-003 OrdersQueue | GET `/api/ordenes` | filtro por estado en pantalla |
| RF-10 | Stock lógico actualizado | IU-002 StockIndicator | GET `/api/productos` | mostrar stock disponible, refrescar tras mutación |
| RF-11 | Validar/reservar stock y confirmar | IU-002 ConfirmOrderAction | POST `/api/ordenes` | backend rechaza stock insuficiente |
| RF-12 | Asignar pedidos a picking | IU-003 OperatorPicker + AssignAction | POST `/api/ordenes/{id}/asignar-picking` | asignación persiste |
| RF-13 | Reasignar pedido | IU-003 ReassignAction | **Sin endpoint específico** | mantener pendiente; exigir nueva API |
| RF-14 | Operario ve pedidos asignados | IU-004 PickingTaskList | GET `/api/picking/tareas` | filtrar propiedad en backend; hoy exposición demasiado amplia |
| RF-15 | Ubicación pasillo/estante/nivel | IU-004 ProductLocation | GET tareas DTO | mostrar ubicación correcta, no inventar defaults |
| RF-16 | Escanear código de barras al retirar | IU-004 ScannerAdapter | **Sin endpoint de escaneo** | lectura física y validación persistida pendientes |
| RF-17 | Alerta código incorrecto | IU-004 ScanMismatchAlert | **Sin endpoint de validación** | backend debe validar código |
| RF-18 | Estado reservado durante picking | IU-004 StatusBadge (sólo lectura) | lógica actual reserva en orden, no en scan | resolver contradicción de momento de reserva |
| RF-19 | Reportar incidencia de daño/faltante | IU-004 IncidenceForm | POST `/api/picking/tareas/{id}/incidencia` | incidencia persistida |
| RF-20 | Marcar lista completada y transferir | IU-004 FinishPickingAction | POST `/api/picking/tareas/{id}/finalizar` | sólo permitir tras validación real (pendiente) |
| RF-21 | Avisar entrada a consolidación | IU-005 ConsolidationQueueAlert | GET órdenes sin push | notificación inmediata pendiente |
| RF-22 | Ver artículos de pedido | IU-005 ConsolidationItems | GET `/api/ordenes/{id}` | lista íntegra |
| RF-23 | Escanear productos para validar | IU-005 ConsolidationScanner | **Sin endpoint de scan** | pendiente de integración scanner |
| RF-24 | Escanear uno e ingresar total de lote | IU-005 BatchQuantityEntry | **Sin API validación lote** | pendiente |
| RF-25 | Bloquear por discrepancia | IU-005 QuantityMismatch | **Sin endpoint de validación** | bloquear en servidor, no sólo IU |
| RF-26 | Empaquetar, código único, etiqueta, listo | IU-005 PackageForm/LabelPreview | POST `/api/consolidacion/{id}/empaquetar` | respuesta código bulto; confirmar condiciones |
| RF-27 | Enviar etiqueta a impresora configurada | IU-005 PrintLabelAction | **Sin interfaz de impresión remota** | verificar impresora y estrategia de impresión |
| RF-28 | Avisar a despacho sobre bulto listo | IU-007 QueueAlert | GET órdenes sin push | notificación inmediata pendiente |
| RF-29 | Asignar camión a uno/varios pedidos | IU-006 TruckAssignmentForm | POST `/api/despacho/asignar-camion` | asignaciones correctas y capacidad |
| RF-30 | Ver paquetes a cargar por camión | IU-007 LoadChecklist | GET órdenes/camiones **sin ruta dedicada** | falta consulta de bultos por camión |
| RF-31 | Escanear bulto previo a carga | IU-007 BarcodeScanPanel | **Sin endpoint de scan bulto** | pendiente |
| RF-32 | Reporte productividad | IU-009 ReportFilters/Table | GET `/api/reportes/productividad` | filtro día/semana/mes, calidad datos |
| RF-33 | Confirmar salida y descontar definitivamente | IU-007 DepartureAction | POST `/api/despacho/{id}/salida` | estado en tránsito sí; deducción final no demostrada |
| RF-34 | Generar GRR PDF con código | IU-007 WaybillMetadata / Download | respuesta con `rutaPdf`, sin GET archivo | generación local del servidor ≠ descarga web |
| RF-35 | Repartidor ve ruta ordenada | IU-008 DeliveryList | GET todas órdenes, **sin endpoint ruta por conductor** | ruta ordenada y exclusiva pendiente |
| RF-36 | Confirmar entrega con DNI y hora | IU-008 ReceiverForm | POST `/api/entrega/{id}/confirmar` | fecha/dni guardados y rol correcto |
| RF-37 | Registrar no entrega y motivo | IU-008 NonDeliveryForm | POST entrega (tipo/motivo) | revisar lógica de tipos distintos de `Rechazada` |
| RF-38 | Mostrar GRR PDF en móvil | IU-008 WaybillViewer | **Sin endpoint GET PDF** | pendiente |
| RF-39 | Actualizar estado a Entregado | IU-008 DeliverySubmit | POST confirmar | probar transiciones y excepciones |
| RF-40 | Auditar autor y cambio de estado | IU-010 AuditLogTable | GET `/api/auditoria` | evento registrado tras operación real |
| RF-41 | Log de entrega/no entrega con GPS y método | IU-010 AuditDetails + IU-008 GPS | GET auditoría, POST entrega | contrastar campos realmente persistidos |

## 3. Reglas para agregar elementos visuales

**Pantalla:** nace de objetivo de actor y navegación; no cada RF implica página separada.
**Formulario:** nace de entradas y validaciones en flujo de CU y DTO request real.
**Botón:** nace de un evento/acción explícita; asociar con método/API y condición de estado.
**Tabla:** nace de una colección a consultar o seleccionar; mostrar sólo datos disponibles en DTO.
**Estado, indicador o alerta:** nace de postcondición, excepción o RNF; debe representar respuesta real y no un éxito simulado.
**Restricción de rol:** se implementa en Angular para UX y también debe existir en Spring Security.

**Registro obligatorio de decisión UI:** ID elemento → CU → RF/RNF → actor → precondición → acción → endpoint → respuesta → transición de estado → prueba → estado (definido/disponible/pendiente).

## 4. Semáforo de madurez por caso de uso (revisión estática)

- **🟢 Contrato base declarado:** login, consulta de clientes/productos/órdenes, creación orden y borrador, alta usuarios/camiones, auditoría.
- **🟡 Parcial:** asignación picking, finalización picking, consolidación, asignación camionera, reportes, entrega.
- **🔴 Brecha central para cumplir el CU:** escaneos validados, reanudar borradores, reasignar picking, descarga PDF, lectura ruta de chofer y carga por bulto.

Color significa **disponibilidad de operaciones en el código**, no aprobación de pruebas de ejecución ni cumplimiento de RNF.

## Actualización autorizada 01/11/2026 — CU006/CU007
Sin nuevos endpoints/DTO. POST asignar-camion valida capacidad acumulada (peso de bultos y número de bultos), conductor activo/rol CHOFER_DE_REPARTO, estado Disponible y órdenes listas sin duplicados ni asignaciones previas. Rechazos de negocio400.
POST /api/despacho/{id}/salida exige asignación única y reserva suficiente; bloquea camión/orden/inventario dentro de transacción. Segunda salida devuelve400; roles autorizados ADMINISTRADOR/OPERARIO_DE_DESPACHO, otros403. Devuelve GRR del camión asignado; rutaPdf sigue siendo archivo del servidor sin descarga web. RF29/RF33 con evidencia real, RF34 parcial. Consulta docs/13_EVIDENCIA_HITO_90.md para pruebas y limitaciones. Reparto permanece suspendido.

## Contrato autorizado y verificado — 01/11/2026, hito95
GET /api/despacho/{id}/guia devuelve GuiaRemisionResponseDTO existente, rutaPdf=null;404 si no existe. GET /api/despacho/{id}/guia/pdf devuelve application/pdf attachment, no-store,nosniff. ADMINISTRADOR/ENCARGADO_DE_ALMACEN/OPERARIO_DE_DESPACHO autorizados; CHOFER_DE_REPARTO requiere pertenencia del pedido y conductor de guía. Otrosroles403; anónimo403 en instancia actual. No se cambió confirmación de reparto. PDFnuevo académico, fallo impide confirmar salida; archivosprevios no se sobrescriben. RF34 habilitado consulta/descarga; RF38 descarga disponible sin visor embebido ni validación en móvil físico. Evidencia y límites en docs/14_EVIDENCIA_HITO_95.md. Estos dosGET amplían el inventario anterior de27 endpoints a29.


## Actualización09/11/2026 — CU002 borradores
La brechaB08 se implementó mediante PUT /api/ordenes/{id}/borrador y POST /api/ordenes/{id}/confirmar, ambos OrdenRequestDTO → OrdenResponseDTO, ADMINISTRADOR/REPRESENTANTE_DE_VENTAS sólo propietario. GETdetalle existente recupera. Guardado sin reserva; confirmación atómica con reserva única/auditoría. Angular ruta /ventas/pedidos/:id/editar. Pruebas y límites en docs/18_BORRADORES_IMPLEMENTADOS.md. La afirmación inicial de ausencia de PUT y reanudación queda sustituida para este flujo. Backend9090 requiere reinicio; integración real se hizo en9091.
