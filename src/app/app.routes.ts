import { pendingOrderGuard } from './features/operaciones/registrar-pedido/pending-order-guard';
import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth-guard';
import { CATALOG_ROUTES } from './features/catalogos/catalogos.routes';
const sales = ['ADMINISTRADOR', 'REPRESENTANTE_DE_VENTAS'];
const warehouse = ['ADMINISTRADOR', 'ENCARGADO_DE_ALMACEN'];
const boards = [
  {
    path: 'despacho/ordenes',
    title: 'Despacho de pedidos',
    roles: ['ADMINISTRADOR', 'OPERARIO_DE_DESPACHO'],
    cu: 'CU-007',
    create: false,
  },
  {
    path: 'reparto/entregas',
    title: 'Reparto de pedidos',
    roles: ['ADMINISTRADOR', 'CHOFER_DE_REPARTO'],
    cu: 'CU-008',
    create: false,
  },
  { path: 'ventas/pedidos', title: 'Pedidos de ventas', roles: sales, cu: 'CU-002', create: true },
  {
    path: 'almacen/ordenes',
    title: 'Órdenes de almacén',
    roles: warehouse,
    cu: 'CU-003',
    create: false,
  },
];
export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  {
    path: 'login', title: 'Iniciar sesión · Alicorp WMS',
    loadComponent: () => import('./features/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'acceso-denegado', title: 'Acceso denegado · Alicorp WMS',
    loadComponent: () => import('./features/errors/access-denied').then((m) => m.AccessDenied),
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () => import('./core/layout/app-shell').then((m) => m.AppShell),
    children: [
      { path: 'inicio', title: 'Inicio · Alicorp WMS', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
      ...CATALOG_ROUTES,
      {path:'despacho/carga', title: 'Carga de camión · Alicorp WMS',canActivate:[roleGuard],data:{roles:['ADMINISTRADOR','OPERARIO_DE_DESPACHO']},loadComponent:()=>import('./features/operaciones/despachar-pedido/verificar-carga/verificar-carga').then(m=>m.VerificarCarga)},
      {path:'almacen/incidencias-picking', title: 'Incidencias de picking · Alicorp WMS',canActivate:[roleGuard],data:{roles:warehouse},loadComponent:()=>import('./features/operaciones/ejecutar-picking/resolver-incidencias/resolver-incidencias').then(m=>m.ResolverIncidencias)},
      {
        path:'reparto/ruta', title: 'Ruta de reparto · Alicorp WMS',canActivate:[roleGuard],data:{roles:['ADMINISTRADOR','ENCARGADO_DE_ALMACEN','CHOFER_DE_REPARTO']},loadComponent:()=>import('./features/reparto/planificar-ruta/plan-ruta').then(m=>m.PlanRuta),
      },
      {
        path: 'consolidacion/ordenes', title: 'Consolidación · Alicorp WMS',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'OPERARIO_DE_CONSOLIDACION'] },
        loadComponent: () => import('./features/operaciones/consolidar-pedido/packing').then((m) => m.Packing),
      },
      {
        path: 'almacen/asignacion-camion', title: 'Asignación de camión · Alicorp WMS',
        canActivate: [roleGuard],
        data: { roles: warehouse },
        loadComponent: () =>
          import('./features/operaciones/asignar-camion/truck-assignment').then((m) => m.TruckAssignment),
      },
      {
        path: 'almacen/asignaciones', title: 'Asignación de picking · Alicorp WMS',
        canActivate: [roleGuard],
        data: { roles: warehouse },
        loadComponent: () =>
          import('./features/operaciones/asignar-picking/picking-assignment').then((m) => m.PickingAssignment),
      },
      {
        path: 'picking/tareas', title: 'Picking · Alicorp WMS',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'OPERARIO_DE_PICKING'] },
        loadComponent: () =>
          import('./features/operaciones/ejecutar-picking/picking-tasks').then((m) => m.PickingTasks),
      },
      {
        path: 'ventas/pedidos/nuevo', title: 'Nuevo pedido · Alicorp WMS',
        canDeactivate: [pendingOrderGuard],
        canActivate: [roleGuard],
        data: { roles: sales },
        loadComponent: () =>
          import('./features/operaciones/registrar-pedido/order-create').then((m) => m.OrderCreate),
      },
      {
        path: 'ventas/pedidos/:id/editar', title: 'Editar borrador · Alicorp WMS',
        canDeactivate: [pendingOrderGuard],
        canActivate: [roleGuard],
        data: { roles: sales },
        loadComponent: () => import('./features/operaciones/registrar-pedido/order-create').then(m => m.OrderCreate),
      },
      ...boards.flatMap((board) => [
        {
          path: board.path,
          title:board.title+' · Alicorp WMS',
          canActivate: [roleGuard],
          data: {
            ...board,
            base: '/' + board.path,
            notice:
              board.path === 'reparto/entregas'
                ? 'Abre un pedido despachado para registrar su entrega total o rechazo.'
                : board.path === 'despacho/ordenes'
                  ? 'Abre un pedido con camión asignado para revisar y confirmar su salida.'
                  : 'Consulta el estado registrado de cada pedido.',
          },
          loadComponent: () =>
            import('./features/operaciones/compartido/order-board/order-board').then((m) => m.OrderBoard),
        },
        {
          path: board.path + '/:id',
          title:'Detalle de pedido · Alicorp WMS',
          canActivate: [roleGuard],
          data: {
            roles: board.roles,
            canDispatch: board.path === 'despacho/ordenes',
            canDeliver: board.path === 'reparto/entregas',
            base: '/' + board.path,
            notice: 'Información registrada por el almacén.',
          },
          loadComponent: () =>
            import('./features/operaciones/compartido/order-detail').then((m) => m.OrderDetail),
        },
      ]),
      {
        path: 'reportes',
        loadChildren: () =>
          import('./features/reportes/reportes.routes').then((m) => m.REPORTES_ROUTES),
      },
      {
        path: 'auditoria',
        loadChildren: () =>
          import('./features/auditoria/auditoria.routes').then((m) => m.AUDITORIA_ROUTES),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/errors/not-found').then((m) => m.NotFound),
  },
];

