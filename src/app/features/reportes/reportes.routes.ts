import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/auth-guard';
export const REPORTES_ROUTES: Routes = [{ path: 'productividad', canActivate: [roleGuard], data: { roles: ['ADMINISTRADOR', 'ENCARGADO_DE_ALMACEN'] }, loadComponent: () => import('./productividad').then(m => m.Productividad) }, { path: 'pronostico', canActivate: [roleGuard], data: { roles: ['ADMINISTRADOR', 'ENCARGADO_DE_ALMACEN'] }, loadComponent: () => import('./pronostico').then(m => m.Pronostico) }];


