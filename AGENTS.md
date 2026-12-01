> Copia para el equipo. Revisar README.md y docs/ESTADO_Y_PENDIENTES.md. Los inventarios iniciales son históricos: no restaurar brechas ya corregidas ni asumir que se completaron todos los RNF.

# Instrucciones del proyecto para Codex — Alicorp WMS Angular

Este repositorio desarrolla el frontend académico Alicorp WMS en Angular, integrado con Spring Boot y SQL Server. La **arquitectura aprobada** es la fuente de referencia antes de escribir código. Leer, en este orden:

1. `docs/01_ARQUITECTURA_MAESTRA_FRONTEND.md`
2. `docs/02_MATRIZ_TRAZABILIDAD.md`
3. `docs/03_CONTRATOS_API.md`
4. `docs/04_BRECHAS_Y_CRITERIOS.md`

## Reglas obligatorias

- Usar Angular standalone, estructura organizada por funcionalidades, rutas lazy, TypeScript estricto y Reactive Forms tipados; mantener consistencia con la versión instalada y consultar guía oficial Angular.
- Siempre explicar **CU, RF/RNF, actor, flujo de negocio, endpoint y pruebas** que justifican una página, componente, botón, tabla o formulario.
- No modificar el backend, SQL, DTO Java o diagramas UML sin aprobación explícita del usuario.
- No inventar endpoints, propiedades de DTO, cambios de estado, roles o reglas de inventario. El backend revisado expone GET, POST (crear y acciones), PUT (actualizar clientes, camiones, productos, usuarios y órdenes en borrador) y la baja lógica `POST /{recurso}/{id}/desactivar`; no existe DELETE ni PATCH (solo declarados en CORS).
- Los módulos pendientes de API no se presentan como operativos. Informar primero la brecha y pedir aprobación para resolverla cuando toque implementarla.
- Nunca inventar IDs como `idUsuarioVentas`; nunca descontar stock en picking o despacho mediante trucos visuales. La API es autoridad sobre seguridad y reglas de negocio.
- Implementar interfaz usable y accesible: teclado, label de formulario, estados carga/vacío/error, errores textuales, responsive para roles operativos.
- No guardar tokens de usuario ni secretos en commits, logs, fixtures públicos o plantillas. El backend de referencia incluye material sensible en archivos de recursos/configuración: no copiarlo a frontend, docs ni prompts; elevarlo para rotación/externalización.
- Antes de editar: inspeccionar archivos existentes para evitar sobrescribir cambios del usuario. Al terminar: explicar qué cambió, pruebas ejecutadas, cuáles no pudieron ejecutarse y riesgos conocidos.
- Trabajar por caso de uso. Hacer primero el plan de archivos a crear/modificar, luego implementar incrementos pequeños y validar build/pruebas.

## Delegación y fuente de verdad

Usar si está disponible la skill oficial `angular-developer` y el servidor MCP oficial Angular CLI para prácticas versionadas, análisis, compilación y pruebas. La skill local `.agents/skills/alicorp-uml-arquitecto/SKILL.md` ayuda a mantener trazabilidad específica de negocio. Las herramientas enriquecen Codex, **no sustituyen** los contratos del backend ni las decisiones documentadas.

## Continuidad solicitada por el usuario

- Al reanudar, leer también `docs/06_ESTADO_IMPLEMENTACION.md` y `docs/07_CONTINUIDAD_Y_PENDIENTES.md`, comprobar los archivos actuales y continuar desde el primer pendiente autorizado.
- Actualizar ambos registros al cerrar cada incremento y antes de finalizar el turno, delegar o aproximarse al límite de contexto disponible. Guardar avances periódicamente: no depender de detectar el último token ni de que una interrupción avise.
- Registrar: cambios y archivos principales, pruebas con resultado real, porcentaje según la rúbrica existente, trabajo incompleto, bloqueos, autorizaciones y siguiente paso concreto.
- Mantener una lista priorizada con casillas. No marcar una tarea completada por tener un archivo creado ni dar por probada la integración por pasar pruebas simuladas.
- Si participan agentes, recoger sus cambios/resultados y anotar qué quedó integrado, pendiente o interrumpido. Verificar su estado actual antes de asumir que siguen ejecutándose.
- No reactivar modificaciones de backend rechazadas por el usuario ni convertir pendientes en aprobaciones. No guardar secretos en los registros.
