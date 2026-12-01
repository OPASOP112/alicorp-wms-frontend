# Continuidad de la copia compartida

Leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md) y el [README](../README.md). Registrar aquí los cambios del equipo, pruebas y pendientes, sin credenciales ni tokens.

## 18/11/2026 — CU-002 alta de pedido (incremento cerrado)

- Causa de "botón en gris" localizada y corregida: [order-create.ts](../src/app/features/operaciones/registrar-pedido/order-create.ts) tenía un `);` suelto que rompía el parseo de la clase; por eso Angular no reconocía `hasStockExceeded` como señal y el binding `[disabled]` evaluaba siempre verdadero.
- [order-create.html](../src/app/features/operaciones/registrar-pedido/order-create.html): semáforo convertido en aviso (`stockExceededLines()`), sin `Number(...)` en plantilla ni `@if` sin `()`; confirmar/guardar ya no se deshabilitan por stock (la API valida al confirmar).
- `setQuantity()` avisa cuando la cantidad supera el stock informado, sin bloquear el envío ni revertir el valor escrito.
- Request de detalle alineado al contrato: se retiró `cantidadSolicitada` (el DTO del backend declara `idProducto` y `cantidad`).
- Navegación posterior al guardado corregida: apuntaba a `/almacen/ordenes` (roles de almacén) y ahora va a `/ventas/pedidos/{idOrden}`, accesible para el Representante de Ventas.
- Pruebas ejecutadas: `npm run build` correcto; `npm test` 353/356 correctas. Fallos restantes ajenos a este cambio (ver [07](07_CONTINUIDAD_Y_PENDIENTES.md)).

## 19/11/2026 — CU-002 alineado al Informe V4 (incremento cerrado)

Contraste contra `Informe Diseño y Arquitectura de Software V4` (CU-002 y RNF-14/19/20/21/22/24). Decisión del usuario: **bloquear con stock insuficiente** (excepción E5) y cerrar CU-002; se **excluyó** RNF-23 (imagen de producto).

- [order-create.ts](../src/app/features/operaciones/registrar-pedido/order-create.ts): `review()` y `save()` ahora **bloquean** si alguna línea supera el stock (paso 6 / RNF-14 / E5); se añadió `maxSuggested()` (E3) y `stockStatusClass()` para el semáforo. `getStockStatus()` refina la semántica RNF-24 (rojo si stock ≤ 0 o la cantidad lo supera; amarillo si stock ≤ `stockMinimo`; verde si es suficiente o no informado). Búsqueda de cliente en **servidor** con `debounceTime(300)` y hasta 50 resultados (RF-06 / RNF-19/20/21), conservando el cliente seleccionado entre búsquedas.
- [order-create.html](../src/app/features/operaciones/registrar-pedido/order-create.html): nueva columna "Stock" con badge verde/amarillo/rojo y "Máx. sugerido"; el bloque de exceso muestra "solicitó X, disponible Y" y deshabilita confirmar/guardar; mensaje "sin resultados" con enlace **Registrar nuevo cliente** (RNF-22 / E1-E2).
- [catalogos-consulta-api.ts](../src/app/features/operaciones/compartido/catalogos-consulta-api.ts): `customers()` consulta `tamano=50` (RNF-21).
- [catalog-page.ts](../src/app/features/catalogos/catalog-page.ts): si la ruta llega con `?nuevo=1` y el rol puede crear, abre el formulario de alta (RNF-22 "desde ahí mismo").
- Pruebas ejecutadas: `npm test -- --watch=false` → 355/356; el único fallo ([navigation.integration.spec.ts](../src/app/navigation.integration.spec.ts)) es la intermitencia conocida y pasa 36/36 al ejecutarse aislado. `order-create.spec.ts` + `catalog-page.spec.ts` en verde (20/20).
- Pendiente autorizado fuera de alcance: RNF-23 (imagen de producto) y corrección de la nota desactualizada de `AGENTS.md` sobre PUT/PATCH/DELETE.

## 19/11/2026 — Barrido DTO por DTO y cierre de brechas (incremento cerrado)

Autorizado por el usuario: "Si realiza el barrido ya que hay que ver que todo coincida". Se contrastaron los **46 DTOs Java** (`src/main/java/com/alicorp/wms/dto`) contra los modelos TS del frontend y [dto-audit-manifest.json](dto-audit-manifest.json).

- Resultado: **46/46 coinciden campo a campo** (tipos `Integer/Long`↔`number`, `BigDecimal`↔`number`, `Boolean`↔`boolean`, fechas↔`string` ISO). Diferencias solo en proyecciones deliberadas (`Customer`, `Product`). El manifiesto quedó validado sin cambios.
- Brecha cerrada (autorizada): CU-002 ahora consume `estadoStock` (RNF-24) del backend. [operaciones.models.ts](../src/app/features/operaciones/compartido/operaciones.models.ts) añade `estadoStock` a `Product`; [order-create.ts](../src/app/features/operaciones/registrar-pedido/order-create.ts) mapea `SIN_STOCK`/`BAJO_STOCK`/`DISPONIBLE` y mantiene el bloqueo Rojo cuando la cantidad supera el stock (E5), con fallback local si la API no informa; `refreshSelectedStock()` detecta cambios de `estadoStock`.
- Nota corregida (autorizada): [AGENTS.md](../AGENTS.md) ahora refleja que el backend expone GET, POST, PUT (clientes/camiones/productos/usuarios/órdenes borrador) y baja lógica `POST /{recurso}/{id}/desactivar`; no existe DELETE ni PATCH.
- Pruebas: `npm run build` OK; `order-create.spec.ts` **9/9** (incluye nueva prueba del semáforo RNF-24).
- Pendiente no autorizado: intermitencia de la suite; RNF-23 (imagen de producto).

## 19/11/2026 — Backend devuelto a su estado previo al k6 (incremento cerrado)

El usuario pidió detener las pruebas de rendimiento y revertir el backend, que queda alineado y sin tocar; el trabajo pasa al **CSS del frontend**.

- Restaurados a su estado original en el backend (solo se habían modificado para la prueba de carga): `application.yml` (`hikari` 20/5/30000, `show-sql`/`format_sql` en `true`, sin `server.tomcat`, sin `bcrypt-strength`, `logging` de Spring Security en `DEBUG`), `SecurityConfig.java` (`BCryptPasswordEncoder()` por defecto) y `AuthService.java` (sin `@Slf4j`, sin coste configurable, sin *rehash* ni `needsRehash()`).
- Eliminada la carpeta `k6/` creada para la prueba. No se tocó SQL, DTO Java ni diagramas.
- Sin pruebas de compilación ni de carga ejecutadas tras la reversión (decisión del usuario). Ver detalle en [07](07_CONTINUIDAD_Y_PENDIENTES.md).

## 19/11/2026 — Mejora visual del frontend y reorden del menú (incremento cerrado)

Solicitud del usuario: el front se ve "demasiado básico"; conservar la gama de colores, mejorar tipografía/espaciado y tablas, y **reordenar el sidebar según el flujo**. No se tocó backend, SQL, DTO ni UML.

- Sistema de diseño global reescrito en [styles.scss](../src/styles.scss): se conservan los tokens de color (`--wms-primary`, semáforos, etc.) y se añaden tipografía, espaciado (`--wms-space-*`), radios/sombras, y componentes reutilizables (botones + `.secondary`, formularios, `.toolbar`/`.grid`/`.fields`/`.filters`, `.panel`/`.card`, tablas con `th` sticky, `.notice`/`.error`, `.badge`, `.stock-badge`, `.sr-only`, `@media print`). Nuevos tokens del menú: `--wms-sidebar-bg/-text/-muted/-hover/-active`, `--wms-header-height`, `--wms-sidebar-width`.
- Layout autenticado [app-shell.ts](../src/app/core/layout/app-shell.ts): grid `sidebar-width + 1fr` con `align-items: stretch` (el sidebar oscuro cubre toda la altura) y diálogo de cierre de sesión con `.actions`. Cabecera [app-header.scss](../src/app/core/layout/app-header/app-header.scss) **sticky** con gradiente y sesión alineada a la derecha.
- Menú lateral: [navigation.ts](../src/app/core/layout/navigation.ts) reordena el grupo **Almacén** al flujo real (Órdenes → Asignación de picking → Picking → **Incidencias de picking** → **Consolidación**). [side-navigation.scss](../src/app/core/layout/side-navigation/side-navigation.scss) pasa a estilo oscuro con tokens, navegación `sticky`, indicador lateral en el enlace activo y toggle responsive con foco visible.
- Armonización de páginas: [operaciones.scss](../src/app/features/operaciones/compartido/operaciones.scss) reducido a capa fina (tablas con desplazamiento interno y cabecera fija) para no anular el diseño global; mismo criterio en [catalog-page.scss](../src/app/features/catalogos/catalog-page.scss), [productividad.scss](../src/app/features/reportes/productividad.scss), [auditoria.scss](../src/app/features/auditoria/auditoria.scss) y [plan-ruta.scss](../src/app/features/reparto/planificar-ruta/plan-ruta.scss) (tokens en lugar de colores fijos). Limpiados los estilos inline rojos de [order-create.html](../src/app/features/operaciones/registrar-pedido/order-create.html) (ahora usa `.error`).
- Pantallas auxiliares: login con tarjeta sobre superficie blanca y degradado de fondo ([login.scss](../src/app/features/login/login.scss)); tarjetas de inicio con elevación/hover ([home.ts](../src/app/features/home/home.ts)); avisos y escáner con tokens ([avisos.scss](../src/app/core/notificaciones/avisos.scss), [barcode-scanner.scss](../src/app/shared/ui/barcode-scanner/barcode-scanner.scss)).
- Pruebas ejecutadas: `npm run build` correcto; `npx ng test --watch=false` → **357/357 en 38 archivos**. La intermitencia conocida no se reprodujo en esta corrida.
- Pendiente no autorizado (sin cambios): RNF-23 (imagen de producto) y diagnóstico de intermitencia de la suite.

## 24/11/2026 — Legibilidad de etiqueta Code 128 en carga

- Diagnóstico: el backend generaba el PNG de la etiqueta del bulto en 300 × 100 px y el frontend lo imprimía a esas dimensiones dentro de una página PDF tamaño carta/A4. El barcode representa un código Code 128 `BULK-ORD-...`; el lector compartido también decía “producto o bulto”, aunque Carga valida exclusivamente el código del bulto.
- Cambios: `BultoConsolidadoService` genera PNG de 900 × 220 px; `packing.html` muestra la imagen hasta 700 px de ancho manteniendo proporción; `styles.scss` imprime solo la etiqueta en página compacta de 190 × 100 mm y conserva la escala. El lector ahora menciona el código solicitado por operación y Carga aclara que debe escanearse `BULK-ORD-...`, no el GTIN.
- Prueba backend: `.\mvnw.cmd -q -o -Dtest=BultoConsolidadoBarcodeTest test` **exit 0**; ZXing volvió a decodificar `BULK-ORD-0000000002` del PNG 900 × 220.
- Pruebas frontend: `npm.cmd run build` **OK**; `npm.cmd test -- --watch=false` **357/357 en 38 archivos**.
- Pendiente: reiniciar backend, recuperar/imprimir una etiqueta nueva y probar cámara e impresora reales. Las pruebas automatizadas no certifican lectura física. No cambió API, SQL, valor del código ni formato Code 128.

## 24/11/2026 — Confirmación manual y orden visual de operaciones

Se cerró el incremento autorizado para ejecutar picking, consolidación y carga sin cámara. Las acciones registran la operación mediante los endpoints ya existentes; no se alteraron contratos ni reglas backend.

- CU-004 / Operario de Picking: [picking-tasks.ts](../src/app/features/operaciones/ejecutar-picking/picking-tasks.ts) confirma la cantidad pendiente con el GTIN asociado a la tarea y la cantidad esperada; la respuesta del servidor actualiza tarea y lista. [picking-scan.spec.ts](../src/app/features/operaciones/ejecutar-picking/picking-scan.spec.ts) alinea expectativas con el fixture de 2 unidades y prueba avance parcial.
- CU-005 / Operario de Consolidación: [packing.ts](../src/app/features/operaciones/consolidar-pedido/packing.ts) envía producto y cantidad al endpoint existente; restringe la cantidad pendiente y no permite empaquetar mientras falten verificaciones persistidas.
- CU-007 / Operario de Despacho: [verificar-carga.ts](../src/app/features/operaciones/despachar-pedido/verificar-carga/verificar-carga.ts) registra el código de bulto seleccionado del manifiesto mediante el endpoint de carga existente y refleja su respuesta.
- CU-001 / usuarios autenticados: [app-header.html](../src/app/core/layout/app-header/app-header.html) y [app-header.scss](../src/app/core/layout/app-header/app-header.scss) muestran la confirmación de cierre anclada al botón «Cerrar sesión», con acciones accesibles y responsive.
- Presentación: [packing.html](../src/app/features/operaciones/consolidar-pedido/packing.html) agrupa consulta/recuperación/impresión de etiquetas; [order-detail.html](../src/app/features/operaciones/compartido/order-detail.html) agrupa salida y acciones PDF; [delivery-confirmation.html](../src/app/features/operaciones/confirmar-entrega/delivery-confirmation.html) agrupa GPS y confirmación; asignación de picking/camión y resolución de incidencias también usan acciones separadas con variantes primaria/secundaria. [plan-ruta.html](../src/app/features/reparto/planificar-ruta/plan-ruta.html) agrupa guardar y reordenar paradas. Los grupos responden a pantalla angosta.
- Pruebas reales de esta corrida: `npm.cmd test -- --watch=false` **362/362 en 39 archivos**; `npm.cmd run build -- --delete-output-path=false` **OK**; Maven enfocado **20/20** en `PickingScanServiceTest`, `ScanVerificationServiceTest` y `CargaBultoServiceTest`. Las pruebas Java reportaron avisos de instrumentación Mockito/JDK, sin fallos.
- Límite: no se hizo prueba integrada contra una instancia backend/SQL con pedidos de prueba. La confirmación manual persiste por API, pero no verifica físicamente un GTIN ni un bulto. Los endpoints conservan validación y auditoría; picking no descuenta stock de nuevo.
- Incidencia de entorno del build: `dist/alicorp-wms/browser/favicon.ico` fue movido a la Papelera de reciclaje. Recuperación solo manual desde la Papelera de Windows. No se asigna un porcentaje global porque la rúbrica/documento vigente no define un cálculo verificable.
- Próximo paso autorizado: prueba integrada con datos de prueba; después iniciar el trabajo de ML con regresión lineal, definiendo primero dataset/variables, ventana de predicción, métrica y forma de mostrar el resultado. No se comenzó ML en este incremento.

## 26/11/2026 — Pronóstico de demanda con regresión lineal (incremento cerrado: backend + frontend)

Autorizado por el usuario («implementación de machine learning», con diseño de frontend «que no incomode la plataforma»). Decisiones acordadas: variable objetivo **demanda por producto**, periodicidad **semanal con horizonte de 4 semanas**, alcance **end-to-end** y ubicación **nueva página en Reportes**. Backend en `C:\Users\rodri\Desktop\EFARQUITECTURA\backend (1)\backend`.

- Backend (nuevo, siguiendo el patrón de `ReporteProductividadController`): `RegresionLineal.java` con `record Ajuste(pendiente, intercepto, mae, rmse, r2)` y `ajustar()`/`predecir()` (mínimos cuadrados puros, sin DB ni Spring); `PronosticoDemandaService.java` agrega la demanda semanal ISO de `detalle_orden` (orden no `Borrador`) en una ventana de 12 semanas y proyecta el horizonte solicitado; DTOs `PuntoSerieDTO`, `PronosticoProductoDTO`, `PronosticoDemandaResponseDTO`; `PronosticoDemandaController.java` expone `GET /api/reportes/pronostico?idProducto&horizonte` para ADMINISTRADOR y ENCARGADO_DE_ALMACEN; `DetalleOrdenRepository.findDemandaPorRango(desde, hasta)`. No se creó tabla nueva ni endpoint de escritura.
- Frontend: [api.models.ts](../src/app/features/reportes/api.models.ts) espeja los DTO; [pronostico-api.ts](../src/app/features/reportes/pronostico-api.ts); página [pronostico.ts](../src/app/features/reportes/pronostico.ts)/[pronostico.html](../src/app/features/reportes/pronostico.html)/[pronostico.scss](../src/app/features/reportes/pronostico.scss) con formulario tipado, KPIs, gráfico SVG propio (sin librerías nuevas) y export CSV; ruta `reportes/pronostico` en [reportes.routes.ts](../src/app/features/reportes/reportes.routes.ts) y entrada «Pronóstico de demanda» en [navigation.ts](../src/app/core/layout/navigation.ts).
- Pruebas: backend `.\mvnw.cmd -q -o -Dtest=RegresionLinealTest -DfailIfNoTests=false test` **exit 0** (compila todo el `main`); frontend `npx ng test --watch=false` **378/378 en 40 archivos** (incluye [pronostico.spec.ts](../src/app/features/reportes/pronostico.spec.ts) 7/7); `npm run build` **OK** (chunk lazy `pronostico` 15.10 kB).
- Faltan datos: `schema.sql` no siembra `orden`/`detalle_orden`, por lo que para ver un pronóstico real deben insertarse pedidos confirmados (no borrador) repartidos por semana. Se entregó el script SQL al usuario. Sin datos la página muestra «Datos insuficientes» con el mensaje del backend.
- Límite: no se ejecutó prueba integrada contra backend/SQL activos con órdenes reales. Riesgo conocido (no tocado en este incremento): `SecurityConfig.java` contiene `new BCryptPasswordEncoder(4)` con comentario «TEMPORAL (PRUEBAS DE CARGA K6)», pese a que el registro del 19/11 indica que se revirtió a `BCryptPasswordEncoder()`.



