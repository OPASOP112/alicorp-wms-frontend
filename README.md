# Alicorp WMS — Frontend para el equipo

Código fuente del frontend académico en Angular 22. Copia preparada el 10/11/2026. Conserva la estructura por casos de uso, servicios, modelos, pruebas y colores del proyecto. Antes de modificar, leer [AGENTS.md](AGENTS.md) y el [estado con pendientes](docs/ESTADO_Y_PENDIENTES.md).

## 1. Qué necesitas

- Node.js **24.20.0**, versión usada para verificar el origen, y npm **11.19.0**.
- Editor de código, por ejemplo VS Code, y navegador actualizado. Las confirmaciones operativas no requieren cámara ni lector físico.
- Backend Spring Boot compatible con estos contratos, iniciado por separado. Para trabajar solo en el código y ejecutar pruebas unitarias no necesitas SQL ni backend activos.

La versión está anotada en `.nvmrc` si utilizas un gestor de Node. Angular 22 requiere una versión compatible de Node; ver [tabla oficial](https://angular.dev/reference/versions). No actualizar Angular o el lockfile solo para iniciar la copia.

## 2. Extraer y abrir la carpeta correcta

Extrae todo el ZIP en una carpeta local. En VS Code abre la carpeta **alicorp-wms**, la que contiene `package.json`, `angular.json`, `src` y este README. No trabajes dentro del ZIP.

En una terminal situada en esa carpeta, verifica:

```powershell
node --version
npm --version
```

## 3. Instalar las dependencias

```powershell
npm ci
```

`npm ci` utiliza `package-lock.json` para reproducir las dependencias. El paquete no incluye `node_modules`; es normal que inicialmente falte. Necesitas conexión al registro de npm o una caché completa. No hace falta instalar Angular CLI globalmente: los comandos npm utilizan el CLI del proyecto.

## 4. Configurar el backend

Por defecto `proxy.conf.json` contiene:

```json
{
  "/api/**": {
    "target": "http://localhost:9090",
    "secure": false,
    "changeOrigin": true
  }
}
```

Las llamadas del frontend usan `/api/...`; Angular las reenvía a ese destino. `localhost:9090` significa **el equipo donde ejecutas Angular**. Si el equipo usa un backend compartido, coordina con su responsable la dirección accesible y modifica únicamente `target`; reinicia Angular después. No copies credenciales SQL ni claves JWT al frontend.

El backend requiere su propia configuración, migraciones y SQL Server funcionando. Este ZIP **no incluye backend, base de datos, datos de ejemplo ni usuarios**. No hay credenciales predeterminadas en el frontend: solicita una cuenta al responsable del backend. Los permisos dependen de esa cuenta y se validan en servidor; no desactives guards para probar.

## 5. Iniciar el frontend

```powershell
npm start
```

Abre **http://localhost:4200**. Detén el servidor con `Ctrl+C`.

Si el puerto ya está ocupado:

```powershell
npm start -- --port 4300
```

Abre entonces http://localhost:4300 y coordina cualquier restricción de origen configurada en backend. Sin backend puede mostrarse el login, pero no funcionará el ingreso ni las operaciones protegidas. No hay modo demo con datos ficticios. La sesión está en memoria: recargar la página requiere iniciar sesión otra vez.

## 6. Compilar y ejecutar pruebas

```powershell
npm run build
npm test -- --watch=false
```

La compilación se genera en `dist/alicorp-wms`. Las pruebas incluidas son unitarias/de componentes con Vitest; no son una suite E2E física ni necesitan una base real. No ejecutar `ng e2e`: esta copia no tiene ese objetivo configurado.

Opcional, con Python y el checkout del backend disponible, audita correspondencia de DTO:

```powershell
python scripts/verify_dto_fields.py --backend "RUTA_AL_BACKEND" --frontend "."
```

El auditor lee los DTO Java; no llama a la API ni modifica backend. La comparación de tipos no demuestra funcionamiento de todos los casos de uso.

## 7. Estructura y reglas de trabajo

```text
src/app/
  core/                         Autenticación, HTTP y estructura principal
  shared/ui/barcode-scanner/     Lector opcional con cámara (no requerido por los flujos actuales)
  features/
    login/                      Inicio de sesión
    catalogos/                  Clientes, productos, usuarios y camiones
    operaciones/
      registrar-pedido/         Pedido nuevo y borradores
      asignar-picking/          Asignación y reasignación pendiente
      ejecutar-picking/         Recolección, confirmación manual e incidencias
      consolidar-pedido/        Validación, bultos y etiquetas
      asignar-camion/           Selección de transporte y carga asignada
      despachar-pedido/         Verificación de carga, salida y guías
      confirmar-entrega/        Resultado de entrega
      compartido/               Modelos/vistas comunes de operaciones
    reparto/                    Planificación manual de paradas
    reportes/                   Productividad
    auditoria/                  Historial
    home/                       Inicio por rol
    errors/                     Acceso denegado y página no encontrada
docs/                           Arquitectura, contratos históricos y pendientes actuales
scripts/                        Auditor de DTO
```

Mantener cada caso de uso en su carpeta con su servicio y DTO. Revisar rutas antes de mover archivos. La API es autoridad sobre stock, identidad, cantidades y permisos. No crear otro componente de asignación de camión fuera de su carpeta ni inventar endpoints para rellenar una pantalla.

## 8. Confirmaciones operativas

Picking y consolidación permiten revisar el producto y confirmar desde la interfaz la cantidad correspondiente; la carga permite seleccionar el código de bulto pendiente del manifiesto. Estas acciones llaman a los endpoints existentes y el servidor valida el GTIN/código de bulto, las cantidades, el estado y los permisos. No requieren cámara ni lector físico y sí registran cambios en el backend; se deben probar con pedidos de prueba.

La confirmación manual no demuestra que una etiqueta física haya sido leída. Si un requisito exige evidencia de lectura óptica, ese alcance debe tratarse como pendiente hasta integrar y probar un lector real. El componente de cámara permanece disponible como recurso opcional, pero ninguna de estas operaciones depende de él.

GPS es opcional y solicita permiso al pulsar su botón; no hay seguimiento continuo. La impresión usa el diálogo del navegador y requiere probar escala y legibilidad en una impresora real.

## 9. Problemas frecuentes

| Problema | Qué revisar |
|---|---|
| `ng` no reconocido | Usar `npm start` o `npm run build` después de `npm ci` |
| PowerShell bloquea `npm.ps1` | Usar `npm.cmd ci` / `npm.cmd start`; no es necesario cambiar la política del equipo |
| Versión Node incompatible | Instalar la versión indicada y volver a ejecutar `npm ci` |
| Login 401 | Cuenta/contraseña y estado del usuario en backend |
| 403 | Rol o propiedad del registro; no se corrige ocultando la respuesta |
| Error de conexión, proxy o 500 | Revisar backend en 9090, configuración y su consola; no asumir que es CORS |
| La confirmación no queda registrada | Revisar sesión, rol, respuesta del backend y conexión al servidor |
| No aparecen pedidos o lector | Rol, asignaciones, estado del pedido y carga inicial de los datos |
| Estilos/cambios no se ven | Guardar archivos y comprobar que la terminal y VS Code usan esta misma copia |

## 10. Alcance de la copia

Esta entrega incluye código y pruebas, `package-lock.json`, configuración, instrucciones y documentación técnica seleccionada. Excluye `.git`, `node_modules`, `.angular`, `dist`, configuración personal de VS Code, logs, respaldos, capturas de las cuentas de prueba y credenciales. Los valores sintéticos de pruebas unitarias son fixtures, no cuentas del sistema.

El sistema no está certificado al 100 %. El [estado y pendientes](docs/ESTADO_Y_PENDIENTES.md) explica brechas y reglas acordadas. Los documentos 01–04 reflejan el diseño inicial y contienen inventarios históricos; no deben usarse para negar endpoints ampliados posteriormente. El backend actualizado y sus contratos son la referencia de integración.

`npm start` es para desarrollo. Para publicar una compilación hay que configurar servidor SPA, reenvío `/api`, HTTPS y entorno del backend. Esa publicación no forma parte de este paquete.

## 11. Verificación de esta entrega

La verificación inicial de la copia independiente registró **356 pruebas en 38 archivos**. En el corte actual, `npm.cmd test -- --watch=false` pasa **362 pruebas en 39 archivos** y `npm.cmd run build -- --delete-output-path=false` compila correctamente. Ver [estado y límites](docs/ESTADO_Y_PENDIENTES.md) y [detalle de la entrega inicial](docs/VERIFICACION_ENTREGA.md).
