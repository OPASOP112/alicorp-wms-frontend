# Verificación de la copia compartida

Fecha: 10/11/2026. Se verificó una copia independiente del contenido entregado:

- Instalación con npm ci usando caché local: correcta (Node 24.20.0/npm 11.19.0).
- npm run build: correcto.
- npm test -- --watch=false: 356 pruebas correctas en 38 archivos.
- Los archivos de src coinciden byte a byte con el proyecto de origen después de retirar el duplicado que impedía compilar.
- Este paquete no incluye node_modules, salida de compilación ni cachés usados para comprobarlo.
- No se ejecutó un nuevo flujo contra backend/base de datos a partir de esta copia. La integración en otro equipo requiere backend compatible y una cuenta.
- No se certifica uso físico de cámara/GPS/impresora ni cumplimiento del 100 % de requisitos.

La instalación de compañeros usa npm ci, que normalmente descarga desde npm. La comprobación offline demuestra que el lockfile se instala con una caché completa; no prueba el estado futuro del registro ni la red de otro equipo.
