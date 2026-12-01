import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';
export interface PendingOrder { busy(): boolean; hasUnsavedChanges(): boolean; }
export const pendingOrderGuard: CanDeactivateFn<PendingOrder> = component => {
  if (!inject(AuthService).isActive()) return true;
  if (component.busy()) return false;
  return !component.hasUnsavedChanges() || window.confirm('Tienes un pedido sin guardar. ¿Quieres salir y descartar estos cambios?');
};

