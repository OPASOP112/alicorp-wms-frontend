import { HttpErrorResponse } from '@angular/common/http';
export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return error instanceof Error ? error.message : 'No se pudo completar la operación.';
  const backendMsg = typeof error.error === 'string' ? error.error : (error.error?.mensaje || error.error?.message || error.error?.error);
  switch(error.status) {
    case 0: return 'No se pudo conectar con el servidor. Comprueba la conexión e inténtalo nuevamente.';
    case 400: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'Revisa los datos ingresados y las condiciones de la operación.';
    case 401: {
      if (error.url?.includes('/auth/login')) {
        if (typeof error.error?.intentosRestantes === 'number') {
          return `Usuario o contraseña incorrecta. Le quedan ${error.error.intentosRestantes} intentos.`;
        }
        return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'Usuario o contraseña incorrectos.';
      }
      return 'La sesión no es válida. Vuelve a iniciar sesión.';
    }
    case 403: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'No tienes permiso para realizar esta operación o acceder a este registro.';
    case 404: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'El registro solicitado no está disponible.';
    case 409: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'Los datos entran en conflicto con un registro existente. Actualiza la consulta antes de continuar.';
    case 423: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'La cuenta está temporalmente bloqueada por 3 minutos.';
    default: return (typeof backendMsg === 'string' && backendMsg.trim()) ? backendMsg : 'El servidor no pudo completar la operación. Inténtalo nuevamente.';
  }
}

