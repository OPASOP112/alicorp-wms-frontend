import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/auth-guard';
export const AUDITORIA_ROUTES: Routes = [{ path: '', canActivate: [roleGuard], data: { roles: ['ADMINISTRADOR', 'ENCARGADO_DE_ALMACEN'] }, loadComponent: () => import('./auditoria').then(m => m.Auditoria) }];


