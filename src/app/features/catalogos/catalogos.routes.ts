import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/auth-guard';
import { CATALOGS } from './catalog-config';
import { CatalogKind } from './catalog.models';
const paths: Record<CatalogKind, string> = { clientes: 'ventas/clientes', productos: 'almacen/productos', usuarios: 'almacen/usuarios', camiones: 'almacen/camiones' };
export const CATALOG_ROUTES: Routes = (Object.keys(paths) as CatalogKind[]).map(kind => ({ path: paths[kind], title: `${CATALOGS[kind].title} · Alicorp WMS`, canActivate: [roleGuard], data: { catalog: kind, roles: CATALOGS[kind].readRoles }, loadComponent: () => import('./catalog-page').then(m => m.CatalogPage) }));

