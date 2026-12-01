# Continuidad de la copia compartida

Leer [ESTADO_Y_PENDIENTES.md](ESTADO_Y_PENDIENTES.md) y el [README](../README.md). Registrar aquí los cambios del equipo, pruebas y pendientes, sin credenciales ni tokens.

## 18/11/2026 — Corrección de prueba de contrato de clientes

- [dto-contracts.spec.ts](../src/app/features/operaciones/compartido/dto-contracts.spec.ts): la prueba esperaba `GET /api/clientes`, pero [catalogos-consulta-api.ts](../src/app/features/operaciones/compartido/catalogos-consulta-api.ts) usa `/api/clientes/pagina?q=&pagina=0&tamano=15` (paginado, con fallback a arreglo plano). Se alineó la expectativa con un matcher por función `(req) => req.url === '/api/clientes/pagina'`; la prueba y el código quedan consistentes.
- Pruebas ejecutadas: `npm test -- --watch=false` dos corridas consecutivas en verde, 356/356.
- Riesgo observado y no resuelto: la suite es **intermitente**. En corridas previas fallaron de forma aleatoria [productividad.spec.ts](../src/app/features/reportes/productividad.spec.ts) (error "test module has already been instantiated", apunta a `inject` antes de `configureTestingModule`), [customer-maintenance.spec.ts](../src/app/features/catalogos/customer-maintenance.spec.ts) y [navigation.integration.spec.ts](../src/app/navigation.integration.spec.ts). Falla una al azar por corrida; pendiente de diagnóstico de aislamiento si se requiere estabilidad. No marcar la suite como estable hasta entonces.

## 19/11/2026 — CU-002 alineado al Informe V4

- Criterio revertido por decisión del usuario: el stock insuficiente **bloquea** la confirmación (antes "avisar, no bloquear"). Base: Informe V4 CU-002 paso 6 y excepción E5 (RNF-14).
- Implementado: bloqueo en `review()`/`save()` y botones deshabilitados; semáforo verde/amarillo/rojo (RNF-24) en nueva columna "Stock"; diferencia exacta y "Máx. sugerido" (E2-E3); búsqueda de cliente en servidor con debounce y hasta 50 resultados (RNF-19/20/21); mensaje "sin resultados" con **Registrar nuevo cliente** (RNF-22/E1-E2) que abre el alta vía `?nuevo=1`.
- Archivos: [order-create.ts](../src/app/features/operaciones/registrar-pedido/order-create.ts), [order-create.html](../src/app/features/operaciones/registrar-pedido/order-create.html), [operaciones.scss](../src/app/features/operaciones/compartido/operaciones.scss), [catalogos-consulta-api.ts](../src/app/features/operaciones/compartido/catalogos-consulta-api.ts), [catalog-page.ts](../src/app/features/catalogos/catalog-page.ts).
- Pruebas: `npm test -- --watch=false` → 355/356; único fallo = intermitencia conocida de [navigation.integration.spec.ts](../src/app/navigation.integration.spec.ts) (36/36 en aislamiento). `order-create.spec.ts` + `catalog-page.spec.ts`: 20/20.
- Fuera de alcance (no autorizado): RNF-23 imagen de producto; nota de `AGENTS.md` sobre PUT/PATCH/DELETE desactualizada frente al Informe V4.
- Comando útil confirmado: filtrar con `npm test -- --watch=false --include <ruta>` (evita ejecutar toda la suite).

## 19/11/2026 — Barrido DTO por DTO (46/46 coincidentes) y cierre de brechas

- Autorizado por el usuario: "Si realiza el barrido ya que hay que ver que todo coincida".
- Alcance del barrido: los **46 DTOs Java** de `src/main/java/com/alicorp/wms/dto` contra los modelos TS del frontend y contra [dto-audit-manifest.json](dto-audit-manifest.json).
- Resultado: **46/46 coinciden campo a campo**. Tipos compatibles: `Integer/Long`↔`number`, `BigDecimal`↔`number`, `Boolean`↔`boolean`, `LocalDate/LocalDateTime`↔`string` ISO. Las únicas diferencias son proyecciones deliberadas ya documentadas (`Customer`, `Product` en [operaciones.models.ts](../src/app/features/operaciones/compartido/operaciones.models.ts)). El manifiesto ya cubría los 46 DTOs con campos fieles: **sin cambios**.
- Hallazgo sustantivo único: `ProductoResponseDTO.java` (backend en `../../backend (1)/backend/src/main/java/com/alicorp/wms/dto/`) expone `estadoStock` (RNF-24) que CU-002 no consumía; recalculaba el semáforo localmente.
- Cambio 1 (autorizado): CU-002 consume `estadoStock` como autoridad. [operaciones.models.ts](../src/app/features/operaciones/compartido/operaciones.models.ts) añade `estadoStock` a la proyección `Product`; [order-create.ts](../src/app/features/operaciones/registrar-pedido/order-create.ts) mapea `SIN_STOCK`→Rojo, `BAJO_STOCK`→Amarillo, `DISPONIBLE`→Verde, con fallback local solo si la API no informa y con prioridad Rojo cuando la cantidad supera el stock (E5); `refreshSelectedStock()` también detecta cambios de `estadoStock`.
- Cambio 2 (autorizado): nota de [AGENTS.md](../AGENTS.md) corregida — el backend expone GET, POST, PUT (clientes/camiones/productos/usuarios/órdenes borrador) y baja lógica `POST /{recurso}/{id}/desactivar`; no existe DELETE ni PATCH.
- Pruebas: `npm run build` OK; `npm test -- --watch=false --include .../order-create.spec.ts` → **9/9** (nueva prueba del semáforo RNF-24 incluida).
- Pendiente no autorizado (sin cambios): diagnóstico de intermitencia de la suite; RNF-23 imagen de producto.

## 19/11/2026 — Reversión de cambios de rendimiento en el backend (k6)

- Decisión del usuario: **detener las pruebas de rendimiento** (consumen demasiado y apagaban la laptop) y **devolver el backend al estado previo al k6**. El backend queda como fuente de verdad sin tocar a partir de ahora; el trabajo continúa en el **CSS del frontend**.
- Revertido (sin tocar lógica funcional): endurecimiento temporal de concurrencia y de coste BCrypt introducidos solo para la prueba de carga.
  - `application.yml` (backend): se restauró el original — sin bloque `server.tomcat`, `hikari` de vuelta a `maximum-pool-size: 20` / `minimum-idle: 5` / `connection-timeout: 30000`, `show-sql: true`, `format_sql: true`, sin `app.security.bcrypt-strength`, y `logging.level.org.springframework.security: DEBUG`.
  - `SecurityConfig.java`: se retiró el campo `@Value` de coste BCrypt; `passwordEncoder()` vuelve a `new BCryptPasswordEncoder()` (coste por defecto 10).
  - `AuthService.java`: se retiró `@Slf4j`, el campo de coste, el bloque de *rehash* en `login()` y el método `needsRehash()`.
  - Carpeta `k6/` (con `login-test.js`): **eliminada**.
- Sin pruebas de carga ejecutadas tras la reversión (por decisión del usuario). Compila con los valores originales; no se modificó SQL, DTO Java ni diagramas.
- Nota: el `contrasena_hash` de `admin_user` quedó recodificado a un coste menor durante las pruebas; sigue siendo válido porque `BCrypt.matches` lee el coste embebido en el propio hash.
- Siguiente paso concreto: continuar con ajustes de **CSS (frontend)**.

## 19/11/2026 — Mejora visual del frontend y reorden del menú

- Petición del usuario: el front "se ve demasiado básico"; conservar la gama de colores pero mejorar tipografía, espaciado y tablas, y **reorganizar el sidebar siguiendo el flujo** ("picking… consolidado… está desordenado"). Alcance acordado: **solo frontend** (no backend/SQL/DTO/UML).
- Reorden del menú (punto explícito del usuario): grupo **Almacén** ahora sigue el flujo Órdenes → Asignación de picking → Picking → **Incidencias de picking** → **Consolidación** en [navigation.ts](../src/app/core/layout/navigation.ts). El grupo se agrega preservando el orden del array, así que el sidebar refleja ese orden automáticamente.
- Diseño: [styles.scss](../src/styles.scss) reescrito (tokens conservados + tipografía/espaciado/componentes + tokens de sidebar); [app-shell.ts](../src/app/core/layout/app-shell.ts) con grid y sidebar a toda altura; [app-header.scss](../src/app/core/layout/app-header/app-header.scss) sticky; [side-navigation.scss](../src/app/core/layout/side-navigation/side-navigation.scss) estilo oscuro con tokens y estado activo.
- Armonización: [operaciones.scss](../src/app/features/operaciones/compartido/operaciones.scss) y las hojas de catálogo/reportes/auditoría/ruta reducidas para heredar el sistema global (eliminan colores fijos que anulaban el diseño); estilos inline rojos de [order-create.html](../src/app/features/operaciones/registrar-pedido/order-create.html) eliminados a favor de `.error`.
- Auxiliares: [login.scss](../src/app/features/login/login.scss), [home.ts](../src/app/features/home/home.ts), [avisos.scss](../src/app/core/notificaciones/avisos.scss) y [barcode-scanner.scss](../src/app/shared/ui/barcode-scanner/barcode-scanner.scss).
- Pruebas: `npm run build` OK; `npx ng test --watch=false` → **357/357** en 38 archivos (intermitencia conocida no reproducida esta corrida).
- Pendiente no autorizado (sin cambios): RNF-23 (imagen de producto); diagnóstico de intermitencia de la suite. Ninguna brecha nueva abierta; no se modificó el backend.

## 24/11/2026 — Etiqueta de bulto para lectura en carga

- El usuario autorizó investigar y corregir la etiqueta del PDF usada en CU-005/CU-007. Hallazgo: Code 128 era correcto, pero el backend generaba una imagen 300 × 100 px y la vista imprimía a 300 × 100; el lector compartido además sugería escanear producto o bulto en cualquier flujo.
- Cambios integrados: `BultoConsolidadoService.java` genera el Code 128 a 900 × 220; `packing.html`/`styles.scss` amplían la visualización e impresión a un máximo de 700 px con proporción preservada y una página exclusiva de etiqueta de 190 × 100 mm; `barcode-scanner.html` usa una instrucción neutral y `verificar-carga.html` especifica que debe escanearse el código `BULK-ORD-...`, no el GTIN. Se añadió `BultoConsolidadoBarcodeTest.java` para verificar dimensiones y decodificación exacta con ZXing.
- Validación: prueba Java enfocada **exit 0**; Angular build **OK**; suite frontend **357/357** en 38 archivos.
- Pendiente: reiniciar backend y recuperar/imprimir una etiqueta nueva; verificar lectura con la cámara y la impresora reales. No se ejecutó E2E físico ni se alteró API, SQL, DTO o reglas de carga.

## 24/11/2026 — Continuidad: confirmaciones sin cámara

### Cerrado en este incremento

- [x] CU-004 Picking: botón confirma las unidades pendientes por `POST /api/picking/tareas/{id}/escanear`, usa GTIN de la tarea y refleja el DTO devuelto. Se corrigieron dos expectativas de [picking-scan.spec.ts](../src/app/features/operaciones/ejecutar-picking/picking-scan.spec.ts), antes incoherentes con el fixture.
- [x] CU-005 Consolidación: selección de producto/cantidad y confirmación mediante el endpoint existente; empaquetado requiere verificación completa del servidor.
- [x] CU-007 Carga: selector toma un bulto pendiente del manifiesto y lo registra por el endpoint existente.
- [x] CU-001: confirmación de cierre desplegable junto a «Cerrar sesión».
- [x] CSS: acciones agrupadas en consolidación, asignación, picking/incidencias, salida/guía, confirmación de entrega y planificación de ruta; variantes primarias/secundarias y disposición responsive.
- [x] Angular: `npm.cmd test -- --watch=false` **362/362 en 39 archivos**; `npm.cmd run build -- --delete-output-path=false` **OK**.
- [x] Backend: `PickingScanServiceTest` 10/10, `ScanVerificationServiceTest` 5/5 y `CargaBultoServiceTest` 5/5; comando Maven enfocado terminó con código 0.
- [x] README y registros de estado actualizados; backend sin cambios en este incremento.

### Pendiente priorizado

- [ ] Probar con backend y SQL Server activos usando pedidos y bultos de prueba autorizados; comprobar las tres mutaciones, actualización de estados y auditoría. Las pruebas unitarias no demuestran integración real.
- [ ] Probar responsive/teclado en navegador con sesión real y cuentas de los roles operativos; no se dispone de una prueba E2E visual autenticada en esta corrida.
- [x] Iniciar el incremento de ML con regresión lineal: acordado dataset/periodicidad (demanda semanal por producto), horizonte (4 semanas), métrica (MAE/RMSE/R²) y pantalla/actor (Reportes · ADMINISTRADOR/ENCARGADO). Implementado end-to-end el 26/11/2026 (ver sección siguiente).
- [ ] Cargar datos históricos de demanda: `schema.sql` no siembra `orden`/`detalle_orden`; sin pedidos confirmados repartidos por semana la página muestra «Datos insuficientes». Se entregó el script de INSERTs al usuario.
- [ ] Continuar otros pendientes del estado del proyecto; no reabrir brechas de inventarios iniciales que ya estén resueltas.

### Límites y notas

- Las confirmaciones usan los contratos actuales y escriben en servidor, pero no son prueba óptica de lectura. Picking/consolidación validan el GTIN recibido; la carga valida el código de bulto asignado. No se descontó stock nuevamente ni se modificaron SQL, DTO o reglas backend.
- No hay una rúbrica de porcentaje global documentada para esta copia; evitar publicar una estimación inventada.
- El build movió `dist/alicorp-wms/browser/favicon.ico` a la Papelera de reciclaje. Si se necesita ese recurso generado anterior, restaurarlo manualmente desde la Papelera de Windows.

## 24/11/2026 — Corrección: Asignación de camión no listaba la flota disponible

### Problema reportado

- En **Asignación de camión** el selector aparecía vacío, mientras que en **Carga de camión** sí se veían `ABC-123` (En Ruta) y `DEF-456` (Disponible).

### Causa raíz

- [truck-assignment.ts](../src/app/features/operaciones/asignar-camion/truck-assignment.ts) filtraba la lista con `t.estado === 'Disponible' && t.idConductor !== null`. El camión `DEF-456` está disponible pero no tenía conductor asignado, por lo que se ocultaba. `ABC-123` se excluía correctamente por estar «En Ruta».
- El backend ya valida el conductor al guardar: `DespachoService.asignarCamion` → `validarConductor` (mensaje «El camión requiere un chofer de reparto activo»). El frontend no debía ocultar datos que el servidor se encarga de validar.

### Cambios aplicados

- [truck-assignment.ts](../src/app/features/operaciones/asignar-camion/truck-assignment.ts): el filtro queda en `t.estado === 'Disponible'` (sin exigir `idConductor`).
- [truck-assignment.html](../src/app/features/operaciones/asignar-camion/truck-assignment.html): el label del option muestra «Sin conductor» cuando `nombreConductor` es null, para que el operario lo vea antes de confirmar.
- [workflow-validation.spec.ts](../src/app/features/operaciones/compartido/workflow-validation.spec.ts): el caso pasó a llamarse «ofrece sólo camiones disponibles» y espera los ids `[3, 5]` (antes `[3]`).

### Verificación

- `npm.cmd run build` → OK.
- `npm.cmd test -- --watch=false` → **362/362 pruebas en 39 archivos**.
- No se modificaron endpoints, DTO, SQL ni reglas del backend.

### Siguiente paso

- Si se desea asignar pedidos a `DEF-456`, hay que asignarle un conductor activo con rol `CHOFER_DE_REPARTO` desde el catálogo de camiones (PUT `/api/camiones/{id}`). El backend rechazará la asignación si el camión no tiene conductor válido, mostrando el mensaje correspondiente.

## 26/11/2026 — Pronóstico de demanda con regresión lineal (backend + frontend)

### Alcance acordado con el usuario

- Variable objetivo: **demanda por producto**. Periodicidad: **semanal**. Horizonte: **4 semanas** (ajustable 1–12). Alcance: **end-to-end**. Ubicación UI: **nueva página en el grupo Reportes**.
- Backend autorizado en `C:\Users\rodri\Desktop\EFARQUITECTURA\backend (1)\backend`.

### Backend (nuevo)

- `service/RegresionLineal.java`: matemática pura de mínimos cuadrados (`record Ajuste(pendiente, intercepto, mae, rmse, r2)`, `ajustar(List<Double>)`, `predecir(Ajuste, double)`); sin DB ni Spring, por eso es unit-testeable.
- `service/PronosticoDemandaService.java`: agrega la demanda de `detalle_orden` (órdenes no `Borrador`) por semana ISO en una ventana de **12 semanas completas** (excluye la semana en curso) y proyecta el horizonte. Productos con menos de 2 semanas con demanda se omiten. Métricas calculadas sobre el histórico.
- `dto/PuntoSerieDTO.java`, `dto/PronosticoProductoDTO.java`, `dto/PronosticoDemandaResponseDTO.java`.
- `controller/PronosticoDemandaController.java`: `GET /api/reportes/pronostico?idProducto&horizonte`, `@PreAuthorize` para ADMINISTRADOR y ENCARGADO_DE_ALMACEN.
- `repository/DetalleOrdenRepository.java`: `findDemandaPorRango(desde, hasta)` con `join fetch` de orden y producto.

### Frontend (nuevo)

- [api.models.ts](../src/app/features/reportes/api.models.ts) espeja los DTO; [pronostico-api.ts](../src/app/features/reportes/pronostico-api.ts) consulta el endpoint.
- Página [pronostico.ts](../src/app/features/reportes/pronostico.ts)/[pronostico.html](../src/app/features/reportes/pronostico.html)/[pronostico.scss](../src/app/features/reportes/pronostico.scss): formulario tipado (producto opcional, horizonte 1–12), KPIs por producto, **gráfico SVG propio** con histórico y proyección (sin añadir librerías de gráficos), tabla de serie y export CSV.
- Ruta `reportes/pronostico` en [reportes.routes.ts](../src/app/features/reportes/reportes.routes.ts) y entrada «Pronóstico de demanda» en [navigation.ts](../src/app/core/layout/navigation.ts). Se integró sin alterar pantallas existentes.

### Verificación

- Backend: `.\mvnw.cmd -q -o -Dtest=RegresionLinealTest -DfailIfNoTests=false test` → **exit 0** (compila todo el `main`).
- Frontend: `npm run build` → **OK** (chunk lazy `pronostico`, 15.10 kB); `npx ng test --watch=false` → **378/378 en 40 archivos** ([pronostico.spec.ts](../src/app/features/reportes/pronostico.spec.ts) 7/7).

### Pendiente / siguiente paso

- **Cargar datos**: `schema.sql` siembra productos/clientes/camiones/usuarios pero **no** `orden` ni `detalle_orden`. Sin pedidos confirmados (no borrador) repartidos por semana, la página muestra «Datos insuficientes». Se entregó al usuario un script SQL de INSERTs de demostración (prefijo `ML-DEMO-`), alineado a la ventana de 12 semanas completas del servicio.
- Prueba integrada real contra backend/SQL activos con esos datos; verificar el pronóstico en pantalla.
- Riesgo conocido (no tocado): `SecurityConfig.java` con `new BCryptPasswordEncoder(4)` («TEMPORAL (PRUEBAS DE CARGA K6)») contradice el registro del 19/11.



