import { Role } from '../auth/auth-service';

export interface NavigationItem {
  label: string;
  path: string;
  description: string;
  roles: readonly Role[];
  /** Agrupación visual en el menú lateral, ordenada según el flujo del negocio. */
  group: string;
}

const admin: Role = 'ADMINISTRADOR';
const warehouse: Role = 'ENCARGADO_DE_ALMACEN';

/**
 * Orden del menú: sigue el flujo operativo del WMS
 * Ventas -> Almacén -> Transporte -> Catálogos -> Reportes -> Auditoría
 */
export const PLANNED_NAVIGATION: readonly NavigationItem[] = [
  // --- Ventas ---
  {
    label: 'Pedidos de ventas',
    path: '/ventas/pedidos',
    description: 'Consulta y preparación de pedidos',
    roles: [admin, 'REPRESENTANTE_DE_VENTAS'],
    group: 'Ventas',
  },
  {
    label: 'Clientes',
    path: '/ventas/clientes',
    description: 'Directorio y registro de clientes',
    roles: [admin, warehouse, 'REPRESENTANTE_DE_VENTAS'],
    group: 'Ventas',
  },

  // --- Almacén ---
  {
    label: 'Órdenes de almacén',
    path: '/almacen/ordenes',
    description: 'Seguimiento de órdenes',
    roles: [admin, warehouse],
    group: 'Almacén',
  },
  {
    label: 'Asignación de picking',
    path: '/almacen/asignaciones',
    description: 'Preparación de la asignación',
    roles: [admin, warehouse],
    group: 'Almacén',
  },
  {
    label: 'Picking',
    path: '/picking/tareas',
    description: 'Listas de recolección',
    roles: [admin, 'OPERARIO_DE_PICKING'],
    group: 'Almacén',
  },
  {
    label: 'Incidencias de picking',
    path: '/almacen/incidencias-picking',
    description: 'Documentar solución de incidencias',
    roles: [admin, warehouse],
    group: 'Almacén',
  },
  {
    label: 'Consolidación',
    path: '/consolidacion/ordenes',
    description: 'Revisión de órdenes para empaquetado',
    roles: [admin, 'OPERARIO_DE_CONSOLIDACION'],
    group: 'Almacén',
  },

  // --- Transporte ---
  {
    label: 'Asignación de camión',
    path: '/almacen/asignacion-camion',
    description: 'Preparación del transporte',
    roles: [admin, warehouse],
    group: 'Transporte',
  },
  {
    label: 'Carga de camión',
    path: '/despacho/carga',
    description: 'Escanear y comprobar bultos cargados',
    roles: [admin, 'OPERARIO_DE_DESPACHO'],
    group: 'Transporte',
  },
  {
    label: 'Despacho',
    path: '/despacho/ordenes',
    description: 'Seguimiento de salida',
    roles: [admin, 'OPERARIO_DE_DESPACHO'],
    group: 'Transporte',
  },
  {
    label: 'Reparto',
    path: '/reparto/entregas',
    description: 'Consulta de órdenes de entrega',
    roles: [admin, 'CHOFER_DE_REPARTO'],
    group: 'Transporte',
  },
  {
    label: 'Ruta de reparto',
    path: '/reparto/ruta',
    description: 'Secuencia de paradas del conductor',
    roles: [admin, warehouse, 'CHOFER_DE_REPARTO'],
    group: 'Transporte',
  },

  // --- Catálogos ---
  {
    label: 'Productos',
    path: '/almacen/productos',
    description: 'Catálogo y existencias informadas',
    roles: [
      admin,
      warehouse,
      'REPRESENTANTE_DE_VENTAS',
      'OPERARIO_DE_PICKING',
      'OPERARIO_DE_CONSOLIDACION',
      'OPERARIO_DE_DESPACHO',
    ],
    group: 'Catálogos',
  },
  {
    label: 'Usuarios',
    path: '/almacen/usuarios',
    description: 'Usuarios y perfiles del almacén',
    roles: [admin, warehouse],
    group: 'Catálogos',
  },
  {
    label: 'Camiones',
    path: '/almacen/camiones',
    description: 'Flota y capacidades',
    roles: [admin, warehouse, 'OPERARIO_DE_DESPACHO'],
    group: 'Catálogos',
  },

  // --- Reportes ---
  {
    label: 'Productividad',
    path: '/reportes/productividad',
    description: 'Indicadores del servicio',
    roles: [admin, warehouse],
    group: 'Reportes',
  },
  {
    label: 'Pronóstico de demanda',
    path: '/reportes/pronostico',
    description: 'Proyección semanal de demanda por producto',
    roles: [admin, warehouse],
    group: 'Reportes',
  },

  // --- Auditoría ---
  {
    label: 'Auditoría',
    path: '/auditoria',
    description: 'Historial de eventos registrados',
    roles: [admin, warehouse],
    group: 'Auditoría',
  },
];

const enabled = new Set([
  '/ventas/pedidos',
  '/ventas/clientes',
  '/almacen/ordenes',
  '/almacen/asignaciones',
  '/picking/tareas',
  '/consolidacion/ordenes',
  '/almacen/incidencias-picking',
  '/almacen/asignacion-camion',
  '/despacho/carga',
  '/despacho/ordenes',
  '/reparto/entregas',
  '/reparto/ruta',
  '/almacen/productos',
  '/almacen/usuarios',
  '/almacen/camiones',
  '/reportes/productividad',
  '/reportes/pronostico',
  '/auditoria',
]);

export const NAVIGATION = PLANNED_NAVIGATION.filter((item) => enabled.has(item.path));

export function navigationFor(role: Role | undefined): readonly NavigationItem[] {
  return role ? NAVIGATION.filter((item) => item.roles.includes(role)) : [];
}
