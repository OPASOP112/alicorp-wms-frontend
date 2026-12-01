> Documento inicial/histórico. Sus menciones a 27 endpoints y APIs pendientes no describen todos los cambios posteriores. Para el estado de esta copia, leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md). Los contratos actuales se contrastan con el backend del equipo.

# ALICORP WMS — ARQUITECTURA MAESTRA DEL FRONTEND (ANGULAR)

**Versión:** 1.0 — 27/10/2026. **Estado:** propuesta de arquitectura lista para revisión e implementación gradual; integración no verificada en ejecución. **Alcance:** arquitectura, no código fuente.

## 0. Fuentes y criterio de verificación

**Documentación suministrada:** `Informe Diseño y Arquitectura de Software V2 (3).docx` (41 requisitos funcionales RF-01…RF-41, requisitos no funcionales, 10 fichas de casos de uso, bocetos de las figuras 31–36, pp. 49–51 de la representación), modelo `RATIONAL ALICORP -DIAGRA DE ESTADOS - ACTUALIZADO1(1).mdl`, y paquete `T2 - Diseño y arquitectura (1).rar` con `backend.zip`, modelo SQL Server y colección `Alicorp_WMS.postman_collection.json`. **Evidencia técnica:** inspección estática de 12 controladores Java, 27 endpoints HTTP, DTO, servicios y seguridad de Spring Boot. Los contratos del código prevalecen para integrar; los RF y CU prevalecen como objetivo funcional. Cualquier diferencia se registra como brecha, sin asumir que ya está implementada.

**No se ha comprobado:** ejecución real de Spring Boot, SQL Server, 27 llamadas HTTP, latencias del sistema, compilación Angular de un repositorio del usuario, conectividad de lectores físicos ni impresoras. No considerar operativa una función sólo porque aparezca en UML, un boceto o Postman.

## 1. Propósito y alcance

Diseñar la aplicación web para **registro de pedidos de bodegas, asignación y ejecución de picking, consolidación, asignación de camión, despacho, reparto, productividad y auditoría**, más autenticación y catálogos auxiliares. Se trata de un WMS académico de Alicorp (no afirmar que es un sistema productivo oficial). El frontend **no** accede directamente a SQL Server ni establece reglas que deban residir en Spring Boot.

### Principios rectores

1. **Trazabilidad RUP/UML:** cada acción de IU debe vincularse a CU, RF/RNF, actor, precondición, transición de estado, endpoint y caso de prueba.
2. **Arquitectura modular por funcionalidad:** una aplicación Angular única (SPA), no microfrontends ni múltiples aplicaciones; separación por `features` y rutas de carga diferida.
3. **Backend autoritativo:** Spring Boot valida roles, disponibilidad, reserva, cambios de estado, cantidades, concurrencia y auditoría. La interfaz nunca fabrica resultados ni descuenta stock localmente como verdad de negocio.
4. **Reutilización sin sobreingeniería:** componentes reutilizables de presentación sólo cuando sirven a varias funcionalidades; componentes de dominio dentro de su feature. No crear 27 componentes por los 27 endpoints ni una página por cada botón.
5. **Diseño responsivo:** ventas/almacén con prioridad escritorio; picking/consolidación para tablet y terminal; reparto prioritariamente móvil.
6. **Seguridad y confiabilidad:** mensajes claros, navegación accesible, manejo coherente de errores, operaciones idempotentes o protegidas contra doble envío cuando corresponde.

## 2. Contexto y capas

**Persona (navegador)** → **Angular WMS** (rutas → páginas → componentes/Reactive Forms → servicios de la funcionalidad → cliente HTTP/interceptor) → **API REST /api/** de Spring Boot (**Spring Security/JWT → controladores → servicios → repositorios**) → **SQL Server**.

**Capa de presentación**: vistas, formularios, estados visibles, accesibilidad y navegación.
**Capa de aplicación frontend**: facades/servicios de feature que coordinan consultas, mutaciones, transformación de DTO en modelos de vista y refrescos.
**Capa de integración**: HttpClient, DTO tipados, URLs relativas `/api`, manejo de errores, interceptores, autenticación y autorización de navegación.
**Infraestructura de desarrollo**: Angular CLI 22, Node compatible, SCSS, configuración de proxy local al backend (puerto 9090 según `application.yml`; `Dockerfile` declara 8080 y requiere alinear el despliegue), pruebas y análisis estático.

### Decisiones tecnológicas

| Tema | Decisión | Razón / condición |
|---|---|---|
| Plataforma | Angular 22, TypeScript estricto, componentes standalone | Proyecto ya creado; coherencia y mantenibilidad |
| Rutas | Angular Router, lazy loading por feature | Roles diferentes y módulos separables |
| Formularios | Reactive Forms tipados | Validación declarada y pruebas |
| HTTP | HttpClient + interceptores funcionales | Contrato REST y token Bearer |
| Estado local de IU | Signals para filtros, selección, carga y estado visual | Evitar complejidad prematura |
| Estado remoto | Servicios con RxJS/HttpClient; invalidación/refresco tras mutaciones | API actual sin push en tiempo real |
| Diseño | SCSS + design tokens; Angular Material/CDK opcional, tras validar estética de los bocetos | Accesibilidad y uniformidad; evitar mezclar librerías |
| Renderizado | SPA sin SSR/SSG | Sistema interno con datos protegidos; SSR no aporta al objetivo actual |
| Seguridad | Guards para experiencia de usuario + verificación obligatoria en Spring Security | Los guards no son frontera de seguridad |
| Store global | No NgRx inicialmente | Dominio dividido en features; reevaluar si aparecen relaciones/estado transversal complejos |
| Pruebas | Unitarias de componentes/servicios, HTTP contract, integración y E2E de CU principales | Evidencia académica, validación de errores y roles |

No usar una persistencia indiscriminada del JWT en `localStorage`: valorar memoria de sesión o `sessionStorage` con mitigación XSS; **el backend no ofrece refresh token**, de modo que la política de recarga de página y expiración debe acordarse. No introducir credenciales o secretos en código/variables públicas del frontend. **Hallazgo de seguridad del backend:** el paquete fuente incluye una clave privada JWT y configuración con credenciales explícitas; se recomienda externalizar y rotar antes de publicar o desplegar, sin trasladar esos secretos a Angular.

## 3. Mapa de actores y permisos

**Roles de negocio del informe:** Representante de Ventas; Encargado de Almacén; Operario de Picking; Operario de Consolidación; Operario de Despacho; Chofer de Reparto. **Rol técnico existente adicional:** ADMINISTRADOR. El backend usa nombres de permisos en `@PreAuthorize` como `REPRESENTANTE_DE_VENTAS`; el login devuelve el texto de rol almacenado en BD; debe normalizarse una vez, de forma explícita y comprobable.

| Perfil | Inicio propuesto | Módulos y acciones principales |
|---|---|---|
| Representante de Ventas | `/ventas/pedidos` | Clientes (consulta, alta), productos/stock (lectura), crear pedido, crear borrador; consulta de órdenes |
| Encargado de Almacén | `/almacen/ordenes` | Bandeja de órdenes, asignar picking, operarios y usuarios, productos, camiones/asignación, productividad, auditoría |
| Operario de Picking | `/picking/tareas` | Ver tareas, ubicación y estados; registrar incidencia y finalizar ítems; escaneo real pendiente de API |
| Operario de Consolidación | `/consolidacion/ordenes` | Ver órdenes; empaquetar; validación escaneada y cuantitativa pendiente de API |
| Operario de Despacho | `/despacho/ordenes` | Consulta, camiones, confirmación de salida; escaneo de carga y descarga GRR pendientes |
| Chofer de Reparto | `/reparto/entregas` | Órdenes y confirmación de entrega; ruta asignada y propiedad de órdenes pendientes de API |
| Administrador (técnico) | `/administracion` o elección de módulo | Acceso a módulos que la API autorice (no sustituye permisos específicos) |

**Regla de acceso:** mostrar sólo menús pertinentes, denegar navegación directa con página 403 y gestionar 401 con retorno a login. El backend debe además verificar propiedad/alcance de recursos (operario asignado, conductor de ruta); algunos endpoints actuales sólo validan roles generales.

## 4. Arquitectura de información, sitemap y rutas

Se propone un **AppShell autenticado** con cabecera (usuario/rol/cerrar sesión), menú condicionado por perfil, área principal y alertas. La pantalla de login usa un layout público separado. Rutas a implementar con carga diferida:

| Ruta de IU | Vista | Evidencia |
|---|---|---|
| `/login` | Autenticación | CU-001, boceto figura 31 |
| `/acceso-denegado` | Error de permisos | RF-04, RNF-13 |
| `/ventas/pedidos` | Tabla y filtros de pedidos | CU-002, figura 32 |
| `/ventas/pedidos/nuevo` | Captura, revisión y confirmación | CU-002, RF-05…11 |
| `/ventas/pedidos/:id` | Detalle y estado de orden | CU-002, endpoint GET por ID |
| `/ventas/clientes` | Búsqueda/alta de clientes | RF-06, RNF-22; complementar CU-002 |
| `/almacen/ordenes` | Bandeja de órdenes confirmadas | CU-003, figura 33 |
| `/almacen/asignaciones` | Asignación simple de picking | CU-003 |
| `/almacen/usuarios` | Alta y consulta de usuarios | RF-03 |
| `/almacen/productos` | Consulta y alta de productos/inventario resumido | RF-10 y apoyo a CU-003; ojo: no hay endpoint para ajustar inventario |
| `/almacen/camiones` | Consulta y alta de camiones | CU-006 |
| `/almacen/asignacion-camion` | Selección de camión y pedidos | CU-006 |
| `/picking/tareas` | Lista de tareas | CU-004, figura 34 |
| `/picking/tareas/:id` | Ejecución de ítem de recolección | CU-004 |
| `/consolidacion/ordenes` | Cola de consolidación | CU-005, figura 35 |
| `/consolidacion/ordenes/:id` | Revisión, bulto y etiqueta | CU-005 |
| `/despacho/ordenes` | Cola de despacho | CU-007, figura 36 |
| `/despacho/ordenes/:id` | Detalle, asignación y salida | CU-007 |
| `/reparto/entregas` | Entregas posibles (no afirmar 'ruta asignada' real) | CU-008 |
| `/reparto/entregas/:id` | Resultado de entrega | CU-008 |
| `/reportes/productividad` | Parámetros, datos y métricas | CU-009 |
| `/auditoria` | Historial de auditoría | CU-010 |
| Ruta desconocida | 404 | Usabilidad |

**Rutas de frontend = propuesta**, no endpoints de backend. Agregar rutas sólo cuando estén justificadas; no incluir enlaces a operaciones inexistentes como si funcionaran.

## 5. Árbol lógico de carpetas y componentes (sin implementación)

    alicorp-wms/
      docs/                            arquitectura, matriz y contratos
      src/app/
        core/
          auth/                         sesión, roles, guards, interceptor y política de token
          http/                         errores globales, configuración de API, petición HTTP
          layout/                       shell, cabecera, navegación, salida
          notifications/                avisos locales, sin prometer realtime
        features/
          login/                        login-page, login-form
          ventas/
            pedidos/                    listado, formulario, productos, resumen, detalle
            clientes/                   buscador y alta
          almacen/
            ordenes/                    bandeja, filtros
            asignaciones-picking/       asignación, selección de operario
            usuarios/                   listado y alta
            productos/                  listado y alta, stock visible
            camiones/                   listado y alta
            asignacion-camion/          selector de órdenes y camión
          picking/                      lista, detalle de ítem, incidencia, progreso
          consolidacion/                cola, comprobaciones visuales, bulto y etiqueta
          despacho/                     cola, detalle, confirmación de salida y GRR metadata
          reparto/                      lista, detalle y resultado de entrega
          reportes/                     productividad
          auditoria/                    historial de cambios
        shared/
          ui/                           botón, campo, tabla, modal, badge, vacíos, avisos, spinner
          models/                       tipos compartidos si se usan por varias features
          formatting/                   fechas, monedas, cantidades
        app.routes.ts                   rutas y lazy loading
        app.config.ts                   proveedores transversales

**Regla:** los DTO, consultas y componentes del dominio viven junto a su feature; `shared` solo para verdaderos reutilizables. Un servicio o componente no debe importar desde las capas de presentación de otro feature en forma circular. No generar los directorios hasta necesitarlos; este árbol describe responsabilidades.

### Componentes transversales

- `AppShell`, `AppHeader`, `SideNavigation`, `UserMenu`, `LogoutConfirmDialog`.
- `PageHeader`, `DataTable`, `SearchField`, `FilterPanel`, `StatusBadge`, `StockIndicator`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmationDialog`, `FormField`, `Pagination`, `Toast`/alertas.
- `ProtectedRoute` es concepto funcional; en Angular corresponde a **guards** (no componente de presentación).
- Códigos de barras: `BarcodeInput/ScannerAdapter` deben distinguir captura de datos vs **validación persistida en API**; sin endpoint real el primero no equivale al segundo.

## 6. Fichas de interfaces y decisiones de componentes

### IU-001 — Gestión de sesión / Login (CU-001)

- **Actor:** cualquier usuario registrado. **Ruta:** `/login`. **RF:** 01, 02, 04. **RNF:** 1–8, 13.
- **Entrada:** usuario, contraseña. **Elementos:** `LoginPage`, `LoginForm`, `PasswordVisibilityToggle`, mensajes de validación, progreso, error y bloqueo; botón Iniciar sesión. En el shell autenticado, botón Cerrar sesión y diálogo confirmatorio.
- **Flujo:** completar campos → validar obligatorios → POST login → interpretar `token`, `username`, `rol` → guardar sesión según política → redirigir al módulo del rol. Error 401: mostrar mensaje de API sin revelar datos internos; 423: cuenta temporalmente bloqueada. Logout: POST autenticado, limpiar token/estado y volver a `/login`; si la revocación falla, distinguir cierre local de revocación remota.
- **API:** `POST /api/auth/login`, `POST /api/auth/logout`. **Guardias:** autenticación y rol. **Pendiente:** comprobar en ejecución expiración/blacklist y decidir manejo de recarga de página y 1 h de inactividad.
- **No crear:** registro público, botón de administrador en Login, enlaces de recuperación no especificados.

### IU-002 — Registrar pedidos de ventas (CU-002)

- **Actor:** Representante de Ventas. **RF:** 05–11. **RNF especialmente:** 14–25. **Rutas:** `/ventas/pedidos`, `/ventas/pedidos/nuevo`, `/ventas/pedidos/:id`.
- **Entrada:** cliente por RUC/DNI, productos y cantidades, prioridad/observación si procede. **Elementos:** `CustomerSearch`, `CustomerSummary`, `ProductCatalog`, `StockIndicator`, `OrderLinesTable`, `QuantityField`, `OrderTotals`, `OrderPreviewDialog`, `SaveDraftAction`, `SubmitOrderAction`, `OrderStatusBadge`.
- **Flujo:** buscar cliente → seleccionar → agregar líneas → consultar stock → resumen → confirmar → POST orden → mostrar número de orden/estado. Alterno: guardar borrador nuevo con POST `/borrador` sin reservar; **no existe editar/recuperar/confirmar borrador mediante API**.
- **API:** GET clientes/productos/órdenes; POST cliente, orden y borrador; GET orden por ID. **Bloqueo P0:** `OrdenRequestDTO.idUsuarioVentas` es obligatorio aunque el servicio contiene un fallback al usuario autenticado y el login no devuelve ese ID. Solucionar en backend, no inventar IDs en la IU.
- **Errores:** cliente no encontrado, producto inactivo, cantidad inválida, stock insuficiente devuelto por servidor, estado desactualizado, doble clic y fallo de red.

### IU-003 — Bandeja y asignación de picking (CU-003)

- **Actor:** Encargado de Almacén. **RF:** 08,09,12,13. **Rutas:** `/almacen/ordenes`, `/almacen/asignaciones`.
- **Elementos:** `OrdersQueueTable` (orden, cliente, fecha, prioridad, estado), `OrderDetailsPanel`, `OperatorPicker`, `OperatorWorkloadIndicator` (sólo si existe dato), `AssignPickingDialog`, `AssignmentResultAlert`, `ReassignAction` deshabilitada/pending.
- **Acción:** seleccionar orden confirmada → seleccionar operario → confirmar → POST asignar-picking → refrescar cola/tareas. **No existe endpoint de reasignación explícita** ni disponibilidad/carga de trabajo garantizadas.
- **API:** GET órdenes, GET usuarios, POST `/api/ordenes/{id}/asignar-picking`, GET tareas (lectura almacén).

### IU-004 — Ejecución de picking (CU-004)

- **Actor:** Operario de Picking. **RF:** 14–20. **Rutas:** `/picking/tareas`, `/picking/tareas/:id`.
- **Elementos:** `PickingTaskList`, `PickingItemCard`, `ProductLocation` (pasillo/estante/nivel), `TaskProgress`, `ScanField` planificado, `IncidenceForm`, `FinishTaskButton`, `MismatchAlert` planificada.
- **Contrato:** GET tareas devuelve elementos individuales de lista, cantidades y ubicación; POST incidencia; POST finalizar. **Riesgo crítico:** finalizar en el código actual marca recolectada la cantidad solicitada sin verificaciones de escaneo; no construir un flujo visual que anuncie verificación real de código de barras.
- **Regla de negocio:** el stock se descuenta al registrar la orden; picking no debe descontarlo por segunda vez. **Pendiente:** validar escaneo contra GTIN y ubicación, evitar duplicados, autorizar propiedad de la tarea, cerrar incidencias.

### IU-005 — Consolidación (CU-005)

- **Actor:** Operario de Consolidación. **RF:** 21–27. **Rutas:** `/consolidacion/ordenes`, `/:id`.
- **Elementos:** `ConsolidationQueue`, `OrderItemsChecklist`, `QuantityReview`, `PackageForm` (peso, observaciones), `PackagingConfirmation`, `BarcodeLabelPreview`, `PrintAction` condicionada.
- **API:** GET órdenes/detalle; POST `/api/consolidacion/{id}/empaquetar` devuelve identificador de bulto y código de barras en base64.
- **Pendiente:** verificación escaneada por unidad/lote y diferencia de cantidades antes de empaquetar; integrar impresión real con dispositivo, no asumir que la mera vista previa imprime automáticamente.

### IU-006 — Asignar camión (CU-006)

- **Actor:** Encargado de Almacén. **RF:** 29. **Rutas:** `/almacen/camiones`, `/almacen/asignacion-camion`.
- **Elementos:** `TruckTable`, `TruckRegistrationForm`, `OrdersForLoad`, `TruckSelection`, `AssignmentSummary`, `AssignTruckConfirmDialog`.
- **Datos:** placa, marca, modelo, capacidad kg, capacidad bultos, conductor (alta); selección de órdenes, turno, ruta, observaciones (asignación).
- **API:** GET/POST camiones; POST asignar-camion. Validaciones reales de capacidad, disponibilidad y duplicidad deben residir en backend; el frontend sólo guía al usuario y puede advertir.

### IU-007 — Despacho (CU-007)

- **Actor:** Operario de Despacho. **RF:** 28,30,31,33,34. **Rutas:** `/despacho/ordenes`, `/:id`.
- **Elementos:** `DispatchQueue`, `LoadChecklist`, `BarcodeScanPanel` pendiente, `TruckSummary`, `DepartureConfirmation`, `WaybillMetadataPanel`, `DownloadWaybillAction` pendiente.
- **API:** GET órdenes/detalle, GET camiones, POST `/api/despacho/{id}/salida`. Respuesta incluye `rutaPdf`, **no archivo PDF descargable mediante endpoint**. El servicio puede elegir un primer camión en ausencia de asignación, lo cual requiere corrección del backend antes de cerrar el CU.
- **Pendiente:** validación de carga escaneada; bloqueo de salida si bultos no validados, deducción final de inventario conforme RF-33, descarga de GRR.

### IU-008 — Confirmación de entrega (CU-008)

- **Actor:** Chofer de Reparto. **RF:** 35–39,41. **Rutas:** `/reparto/entregas`, `/:id`.
- **Elementos:** `DeliveryList`, `DeliverySummary`, `DeliveryOutcomeSelector`, `ReceiverIdentityForm`, `NonDeliveryReason`, `GPSCaptureConsent`, `DeliveryConfirmation`, `WaybillViewer` pendiente.
- **API:** GET órdenes/detalle, POST `/api/entrega/{id}/confirmar`. Datos: tipo, DNI y nombre receptor, GPS, motivo/observaciones, firma.
- **Pendiente:** listado de ruta asignada por conductor, acceso al PDF de GRR, verificación de titularidad de la orden, semántica de estados. El backend actual considera entregado todo `tipo` distinto de `Rechazada`, incluso escenarios que pueden requerir tratamiento distinto; revisar antes de habilitar.

### IU-009 — Productividad (CU-009)

- **Actor:** Encargado de Almacén. **RF:** 32. **Ruta:** `/reportes/productividad`.
- **Elementos:** `ReportFilters` (operario, desde/hasta), `KpiSummary` (pedidos, tiempo, incidencias, productos), `ProductivityTable`, `ExportAction` pendiente.
- **API:** GET `/api/reportes/productividad?idOperario=&fechaInicio=&fechaFin=`. **Precaución:** algoritmo actual usa tiempo fijo y datos agregados con limitaciones de filtros; no presentar las cifras como precisión operativa certificada. Exportación no expuesta en backend.

### IU-010 — Auditoría (CU-010)

- **Actor:** Encargado de Almacén. **RF:** 40,41. **Ruta:** `/auditoria`.
- **Elementos:** `AuditLogTable`, `AuditFilters` (locales inicialmente), `AuditEventDetail`, `DateRange`, `ErrorRetry`, `ExportAction` pendiente.
- **API:** GET `/api/auditoria`; la API devuelve lista completa, sin parámetros de filtros/paginación/exportación. No enviar filtros que backend no soporta; filtrar localmente sólo si el volumen es pequeño y autorizado.

## 7. Modelo de navegación por rol y estados de pantalla

**Shell:** usuario autenticado ve sólo módulos relevantes al rol; CTA global de cierre de sesión con confirmación; encabezado con rol y nombre de usuario. Cambios de rol requieren nueva autenticación o verificación con servidor, no mutar el valor local.

**Patrón de estado para cada página:** inicial → cargando → contenido / vacío / error; toda mutación → confirmación (si destructiva o irreversible), enviando, éxito y refresco de consulta o error. Reintento explícito si falló lectura; evitar el doble envío. Formularios: intacto / modificado / inválido / válido / enviando. Eventos de stock no deben deducirse de pantallas desactualizadas.

**Estados reportados por backend (texto actual):** `Borrador`, `Confirmado`, `En Picking`, `Listo para Consolidar`, `Listo para Despacho`, `Asignado a Camión`, `En Tránsito`, `Entregado`, `No Entregado`. La documentación UML usa algunas denominaciones diferentes: resolver con una tabla aprobada de transiciones, no confiar sólo en cadenas visibles. Mostrar etiquetas amigables, conservar valores del backend para control de flujo.

## 8. Estrategia de seguridad y manejo de sesión

- `AuthService`: login/logout, almacenamiento de sesión, usuario, rol y expiración.
- Interceptor de autenticación: adjuntar Bearer a llamadas API protegidas; no enviar a dominios ajenos.
- Guard de sesión y guard de rol: bloquear rutas, pero recordar que la autoridad es Spring Security.
- HTTP 401: vaciar sesión y regresar a Login; 403: pantalla Sin permisos; 423: bloqueo temporal; 400: validaciones; 404: recurso no encontrado; 409: conflicto; 5xx/red: estado reintentable. Verificar estructura real de errores de `GlobalExceptionHandler` antes de codificar adaptador.
- Inactividad: RNF-8 exige cierre tras una hora sin actividad; requiere monitor de interacción del cliente y coordinación con expiración/revocación del token en el servidor.
- Auditoría: los eventos de negocio los registra el backend; nunca confiar en mensajes o logs emitidos solo en navegador para cumplimiento.
- Protección XSS, campos DNI/GPS y políticas de autorización por identidad; evitar exponer datos de otras rutas de reparto.

## 9. Datos, DTO, contratos y consistencia

- Los tipos de TypeScript se derivarán de los *DTO response/request* Java; no de las entidades SQL ni de etiquetas del HTML.
- Identificadores `idOrden`, `idCliente`, `idProducto`, `idUsuario`, `idLista` no son equivalentes.
- Montos numéricos (`BigDecimal`) se presentan como PEN, con formato local; el backend decide redondeo y montos.
- Fechas `LocalDateTime` no incluyen zona horaria; establecer criterio de interpretación para Lima con el equipo backend y evitar conversiones a UTC que muevan fechas/hora.
- `stockDisponible` significa la cifra informada por API, no stock físico total. En confirmación de orden se descuenta disponibilidad; no volver a descontar en picking.
- Listados actuales devuelven arreglos completos; paginación de la IU es local mientras el backend no ofrezca cursores/páginas. Controlar volumen y permisos.
- No crear endpoints supuestos ni falsificar `idUsuarioVentas`.

## 10. RNF que condicionan directamente al frontend

| Grupo | Requisito de diseño |
|---|---|
| Accesibilidad y mensajes | errores textuales junto al color (p. ej., RNF-52), foco visible, labels, teclado, lectores de pantalla |
| Búsqueda | consultar clientes por documento; autocompletar, estado vacío, paginación visual (RNF-19–23) |
| Inventario | semáforos de stock y actualización coherente después de operaciones (RNF-24,32) |
| Operaciones | no duplicar asignaciones/confirmaciones; bloquear botones durante envíos; manejo de conflictos (RNF-34–41,68–73) |
| Picking | ubicación legible en móvil, lectura de códigos, resultados claros y manejo de duplicados (RNF-42–63) |
| Incidencias | registro en pocos pasos, sin pérdida de información (RNF-64–67) |
| Consolidación | validar cantidades, etiquetado legible, impresoras compatibles, conservar trazabilidad (RNF-74–86) |
| Productividad, despacho y reparto | formularios de confirmación, PDF y móvil según apartados respectivos |
| Latencias | metas de segundos de los RNF son **criterios de aceptación a medir**, no garantías deducibles del diseño |

## 11. Testing y definición de terminado (DoD)

**Por funcionalidad:** ficha de CU aprobada → trazabilidad de RF/RNF → mockup → contratos de request/response y roles → error/estado alternativo → unidad/HTTP testing → pruebas manuales responsive → integración con API real → captura/evidencia académica.

**Pruebas prioritarias:** login válido, 401, 423, cierre y 403; pedido con stock y sin stock; doble envío; asignación concurrente; acceso picking desde rol incorrecto; incidencia y fin de tarea; consolidación sin validación de escaneo (debe declarar pendiente); salida sin camión real (no se puede dar por válida); entrega rechazada/entrega parcial; filtros y datos reales de productividad; auditoría e inactividad.

**No considerar completado** un CU con botones que sólo cambian el HTML cuando el requisito implica actualización persistida en SQL Server. Separar “UI preparada”, “API integrada” y “E2E comprobado”.

## 12. Implementación por incrementos RUP (orden recomendado)

1. **Hito 0 — Contrato y riesgos:** revisar discrepancias P0; aprobar rol, estado y DTO; pruebas manuales de Swagger/Postman.
2. **Hito 1 — Base Angular:** AppShell, rutas lazy, core/auth, manejo global de errores, design system mínimo y 403/404.
3. **Hito 2 — CU-001:** Login, logout, JWT, roles e inactividad; pruebas del contrato real.
4. **Hito 3 — CU-002:** Consulta clientes/productos, nueva orden, vista previa, confirmación, borrador nuevo; bloquear acciones que requieren mejoras de backend.
5. **Hito 4 — CU-003 / CU-004:** Cola de almacén, asignación simple, lista de picking, incidencias y finalización; no simular escaneos válidos.
6. **Hito 5 — CU-005 / CU-006 / CU-007:** Consolidar, bulto, camiones, despacho y guía; completar backend faltante antes de certificar.
7. **Hito 6 — CU-008 / CU-009 / CU-010:** Entrega móvil, reportes, auditoría; validar acceso por conductor y calidad de cifras.
8. **Hito 7 — Entrega:** corrección de brechas, responsividad, pruebas, evidencia, diagramas de componentes/despliegue y documentación RUP.

## 13. Decisiones pendientes que requieren aceptación

- `ADR-01`: Angular 22 standalone + SPA sin SSR (aceptar).
- `ADR-02`: estructura por features + carga diferida (aceptar).
- `ADR-03`: Material/CDK frente a componentes propios alineados a bocetos (evaluar tras wireframes).
- `ADR-04`: política de token, expiración, refresh ausente e inactividad (definir con backend).
- `ADR-05`: diccionario único de roles/estados y transiciones (definir con backend).
- `ADR-06`: scanner HID/teclado versus lector móvil/cámara; especificar equipo y API de validación (pendiente).
- `ADR-07`: impresión vía navegador/servicio local con configuración de impresora (pendiente).
- `ADR-08`: notificaciones en tiempo real; hoy no hay WS/SSE (pendiente, alternativa de polling temporal).
- `ADR-09`: correcciones de integridad de inventario, asignación y despacho (obligatoria antes de puesta en marcha).

**Para la relación detallada CU → IU → componentes → RF → endpoint, ver `02_MATRIZ_TRAZABILIDAD.md`; para 27 endpoints, ver `03_CONTRATOS_API.md`; para bloqueos, ver `04_BRECHAS_Y_CRITERIOS.md`.**
