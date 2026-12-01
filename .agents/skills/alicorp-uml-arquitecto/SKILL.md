---
name: alicorp-uml-arquitecto
description: Especialista en trazabilidad UML/RUP y arquitectura funcional del frontend Angular de Alicorp WMS. Usar para analizar pantallas, componentes, menús, permisos, flujos, DTO, endpoints y decisiones antes de implementar cada caso de uso.
---

# Flujo de análisis de una funcionalidad

1. Identificar el caso de uso CU-001…CU-010 y sus actores, RF/RNF, flujo principal, alternos, excepciones, precondiciones y postcondiciones, usando documentación del usuario.
2. Revisar `docs/01_ARQUITECTURA_MAESTRA_FRONTEND.md` y `docs/02_MATRIZ_TRAZABILIDAD.md`; si algún punto no está sustentado, marcarlo como propuesta, no como requisito.
3. Confirmar en `docs/03_CONTRATOS_API.md` el contrato previsto. Si está montado el backend, contrastar la versión exacta de controller/service/DTO con la del documento; si difiere, detener implementación dependiente y registrar un conflicto de contrato.
4. Consultar `docs/04_BRECHAS_Y_CRITERIOS.md` para impedir que una IU simule una operación todavía inexistente.
5. Entregar primero una ficha de IU: ID, actor, propósito, ruta, datos de entrada, controles y razón UML, estado, evento, endpoint, respuesta, errores, permisos, diseño responsive, pruebas.
6. Proponer árbol de componentes y responsabilidades, distinguiendo UI, datos, servicio HTTP, guard y reglas del servidor. Evitar `shared` para componentes usados sólo en una feature.
7. Pedir aprobación antes de modificar backend, añadir librerías pesadas, cambiar decisiones ADR, realizar operaciones irreversibles o reemplazar archivos existentes.
8. Una vez autorizado a codificar, usar las prácticas de la skill oficial `angular-developer` y MCP Angular CLI si están disponibles; realizar pruebas y documentar evidencias.

# Restricciones relevantes de este dominio

- Reserva de stock al crear orden; no volver a descontar por picking.
- `idUsuarioVentas` requiere resolución backend; no falsificar ID.
- Escaneo de picking/consolidación/carga aún sin API dedicada.
- Reasignación picking y edición de borrador sin endpoints específicos.
- La ruta PDF en DTO de GRR no es enlace de descarga navegable.
- No prometer ruta exclusiva del chofer ni calidad exacta de productividad.

# Formato de salida sugerido

**Ficha propuesta:** CU y RF/RNF; actores y rol; ubicación/ruta; controles UI con fuente; servicios y DTO; estados; permisos; excepciones; dependencias/backend faltante; pruebas; estado listo/parcial/bloqueado.
