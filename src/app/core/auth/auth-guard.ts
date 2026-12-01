import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth-service';
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isActive() || inject(Router).parseUrl('/login');
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isActive()) return router.parseUrl('/login');
  const roles = route.data['roles'] as readonly Role[] | undefined;
  const session = auth.session();
  return (
    (session !== null && (!roles || roles.includes(session.rol))) ||
    router.parseUrl('/acceso-denegado')
  );
};

