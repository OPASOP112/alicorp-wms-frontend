> Documento inicial/histórico. Sus menciones a 27 endpoints y APIs pendientes no describen todos los cambios posteriores. Para el estado de esta copia, leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md). Los contratos actuales se contrastan con el backend del equipo.

# ALICORP WMS — BRECHAS, DEPENDENCIAS DE BACKEND Y CRITERIOS DE APROBACIÓN

## 1. Clasificación

- **P0 / bloqueante:** afecta integridad de datos, identidad, permiso, cantidad, stock o operación crítica y debe resolverse para declarar el CU operativo.
- **P1 / importante:** requisito funcional relevante sin contrato API suficiente; se puede avanzar el diseño visual, pero no finalizar integración.
- **P2 / mejora o infraestructura:** optimización, estilo, instrumentos y refinamiento.

## 2. Registro de brechas priorizadas

| ID | Nivel | Evidencia revisada | Qué requiere del backend o del diseño | Impacto en Angular |
|---|---|---|---|---|
| B-01 | P0 | `OrdenRequestDTO.idUsuarioVentas` es obligatorio; `AuthResponseDTO` sólo retorna token/username/rol. `OrdenService` intenta obtener ID del principal si no llega. | Eliminar obligación de ID suministrado por cliente y usar usuario del token, o devolver identidad autenticada de forma segura. | No crear orden enviando ID inventado ni identidad de otra persona. |
| B-02 | P0 | `PickingService.finalizarTarea` asigna cantidad solicitada como recolectada; no endpoint para validar código escaneado. | Captura verificable de GTIN, cantidades, posición y responsabilidad; rechazar finalización incompleta. | No anunciar 'escaneado/validado' con comprobación solo en JavaScript. |
| B-03 | P0 | `OrdenService.crearOrden` reduce `Inventario.stockDisponible`; RF-18 describe reserva en picking, RF-33 deducción definitiva al despacho. | Definir stock físico, disponible, reservado y momento de decremento para que sólo ocurra una vez. | Mostrar stock informado por servidor; no recalcular saldos de negocio. |
| B-04 | P0 | `PickingService.asignarPicking` no exige explícitamente estado anterior confirmado ni comprueba propiedad/duplicados en servicio observado. | Validar transición, rol del operario y asignación única; competencia concurrente. | Deshabilitar CTA cuando la pantalla detecte estado inválido, pero API debe hacer cumplir reglas. |
| B-05 | P0 | `DespachoService.salidaDespacho` puede usar el primer camión cuando no encuentra asignación. | Exigir camión correcto y bulto validado; nunca seleccionar silenciosamente vehículo alternativo. | Confirmar salida sólo con asignación verificada por API. |
| B-06 | P0 | `EntregaService.confirmarEntrega` trata cualquier tipo distinto de `Rechazada` como entregado y toma ruta existente o la crea con primer camión. | Definir tipos de entrega (completa/parcial/no entrega), pertenencia al chofer y ruta real. | No ofrecer opciones de resultado cuyo efecto en backend sea equivocado. |
| B-07 | P0 | Listados orden/tareas y detalle autorizan por rol genérico; GET list devuelve todas. | Filtrado por creador/operario/chofer y autorización por recurso. | Ocultar registros no autorizados no sustituye control en backend. |
| B-08 | P1 | Sin endpoint de actualizar/confirmar borrador existente. | PUT/PATCH o transición de borrador con reglas de reserva, y recuperación controlada. | Guardar borrador nuevo sí; reanudar/confirmar no. |
| B-09 | P1 | Sin endpoint de reasignar picking; sólo `asignar-picking`. | Operación de reasignación transaccional, notificar anterior y nuevo. | Mostrar estado pendiente; no reaprovechar asignar para fingir reasignación. |
| B-10 | P1 | Sin escaneo/validación de consolidación ni comparación de lotes. | API para confirmar cantidades, faltantes y bloquear empaquetado. | Preparar IU, no declarar validación digital. |
| B-11 | P1 | Sin endpoint lectura/validación de bultos cargados a camión. | Relación carga-bulto-camión, escaneo y bloqueo de salida incompleta. | Checklist real sólo cuando exista DTO de carga. |
| B-12 | P1 | `GuiaRemisionResponseDTO.rutaPdf` es ruta servidor; no GET de PDF. | GET autorizado para visualizar/descargar GRR con Content-Type y permisos. | Mostrar metadatos sí; no crear enlace filesystem a navegador. |
| B-13 | P1 | Sin ruta/lista de entrega para conductor ni orden por parada. | API de ruta por identidad, secuencia y estados, comprobación de propiedad. | Página reparto será lista parcial sin prometer ruta precisa. |
| B-14 | P1 | RF-08/21/28 demandan avisos inmediatos; no SSE/WebSocket. | Proveer eventos push o aceptar polling controlado como decisión ADR. | No rotular polling como tiempo real garantizado. |
| B-15 | P1 | RF-06 solicita buscar por documento; cliente GET no expone búsqueda filtrada. | API consulta por documento y paginación en dataset grande. | Filtro local sólo temporal y con volumen acotado. |
| B-16 | P1 | Reporte productividad usa estimaciones/constantes y conteos parcialmente globales. | Corregir definición KPI, filtro por operario y periodo, medición de tiempos. | Presentar como datos del servicio, no exactitud garantizada. |
| B-17 | P1 | Exportación CSV/PDF auditoría/productividad sólo figura en especificaciones. | Endpoints/estrategia de exportación autorizada y trazable. | No mostrar botón funcional sin diseño aprobado. |
| B-18 | P1 | Impresión automática de etiquetas sin integración verificada. | Acordar formato/impresora/driver y canal de impresión. | Vista previa base64 ≠ envío a impresora. |
| B-19 | P1 | `SecurityConfig` permite orígenes CORS `*`; revocación token mediante blacklist en memoria. | Revisar orígenes por entorno y persistencia de revocación si hay varias instancias. | Usar proxy dev y no asumir seguridad multiinstancia. |
| B-20 | P2 | API sin paginación/orden/filtros en la mayoría de listados. | Paginación servidor cuando crezca volumen. | Paginación en cliente sólo provisional. |
| B-21 | P2 | Imágenes de productos exigidas por RNF-23; `ProductoResponseDTO` no expone URL de imagen. | Decidir origen de imagen/placeholder y API si se requiere. | No inventar fotografía específica por producto. |
| B-22 | P0 seguridad | `src/main/resources/private.pem` está empaquetado en backend; archivos de configuración incluyen credenciales definidas explícitamente. | Externalizar/rotar secretos y credenciales antes de publicar repositorio o desplegar; excluir material sensible del frontend, historial Git y paquetes compartidos. | Nunca copiar claves privadas ni credenciales a Angular o Codex como texto de prompt. |
| B-23 | P1 despliegue | `application.yml` configura puerto 9090; `Dockerfile` declara `EXPOSE 8080`. | Alinear exposición de puertos y entorno de ejecución; comprobar con instancia real. | Proxy Angular debe apuntar al puerto en que efectivamente escucha Spring Boot. |

## 3. Alineación de estados y transiciones

Secuencia operativa aproximada del código de servicios revisado: **Borrador** (sólo nueva creación) → **Confirmado** (creación de orden) → **En Picking** (asignar) → **Listo para Consolidar** (todas listas de picking finalizadas) → **Listo para Despacho** (empaquetar) → **Asignado a Camión** → **En Tránsito** (salida) → **Entregado** / **No Entregado** (confirmación). Esta secuencia **no constituye una máquina de estados formal validada en backend**; varios servicios no comprueban todas las transiciones. Debe contrastarse con los 10 diagramas de estados de Rational Rose y corregirse en el backend antes de dar el proceso por cerrado. Los nombres del documento UML no son idénticos a todos los nombres del servicio.

## 4. Contratos que deben acordar equipo de backend y frontend

| Tema | Pregunta a resolver | Criterio de aceptación |
|---|---|---|
| Identidad usuario | ¿Se obtiene ID vendedor del JWT, sin confiar en el cliente? | Crear pedido como vendedor autenticado; sin posibilidad de suplantación |
| Stocks | ¿Qué campos expresan disponible, reservado y físico? | Mismos saldos tras orden → picking → despacho; cero doble descuento |
| Pertenencia | ¿Operario/chofer sólo ve y muta sus tareas? | 403/404 para recursos no propios |
| Scanner | ¿Lector HID, cámara o ambos? ¿Código GTIN? | Escaneo válido persistido, repetidos bloqueados y tiempo medido |
| Incidencias | ¿Cuándo bloquean finalización? | Pedido incompleto no se marca recolectado arbitrariamente |
| Packing | ¿Unidad/lote, cantidades, múltiples bultos? | Código único y etiquetas verificadas |
| Camiones | ¿Capacidad, estado, disponibilidad, ruta? | No excede capacidad ni duplica asignación |
| PDF | ¿GET autenticado por ID guía/orden? | Vista/descarga sólo para usuarios autorizados |
| Entrega | ¿Valores de `tipo`, DNI, GPS, firma, parcial/rechazo? | Cada variante da estado correcto y auditado |
| Sesión | ¿Expiración, logout, refresh, inactividad? | Comportamiento reproducible tras expirar/revocar token |
| Notificaciones | ¿SSE, WS o polling aceptado? | RF de aviso medible según especificación aprobada |

## 5. Criterios de aprobación arquitectónica antes de codificar cada feature

Una funcionalidad pasa a implementación cuando: actor y CU están identificados; sus RF/RNF están enlazados; hay wireframe y árbol de componentes; se conocen los DTO request/response; las precondiciones y transiciones están definidas; existe endpoint o se declara explícitamente pendiente; se han definido accesibilidad, errores y pruebas; el equipo acepta los riesgos que queden.

**Uso de Codex:** el agente debe abrir los cuatro documentos de arquitectura antes de diseñar una feature nueva, comprobar endpoints en controladores Java, y reportar diferencias sin cambiarlos automáticamente. Nunca usar sólo la colección Postman como prueba de funcionalidad real.

Actualización01/11/2026: B-12 consulta/descargaGRR resuelta en alcance autorizado, ver doc14. Persistenciafuera de target y backup pendientes. Reparto/escáner/impresión/borradores y demás brechas no se cierran por este incremento.


## Actualización09/11/2026 — CU002 borradores
La brechaB08 se implementó mediante PUT /api/ordenes/{id}/borrador y POST /api/ordenes/{id}/confirmar, ambos OrdenRequestDTO → OrdenResponseDTO, ADMINISTRADOR/REPRESENTANTE_DE_VENTAS sólo propietario. GETdetalle existente recupera. Guardado sin reserva; confirmación atómica con reserva única/auditoría. Angular ruta /ventas/pedidos/:id/editar. Pruebas y límites en docs/18_BORRADORES_IMPLEMENTADOS.md. La afirmación inicial de ausencia de PUT y reanudación queda sustituida para este flujo. Backend9090 requiere reinicio; integración real se hizo en9091.
