import { Role, ROLES } from '../../core/auth/auth-service';
import { CatalogKind } from './catalog.models';

export interface CatalogField { key: string; label: string; type?: 'text' | 'number' | 'email' | 'password' | 'role' | 'driver'; required?: boolean; pattern?: string; maxLength?: number; integer?: boolean; help?: string; }
export interface CatalogColumn { key: string; label: string; }
export interface CatalogConfig { title: string; description: string; evidence: string; singular: string; id: string; readRoles: readonly Role[]; writeRoles: readonly Role[]; fields: CatalogField[]; columns: CatalogColumn[]; }
const managers: readonly Role[] = ['ADMINISTRADOR', 'ENCARGADO_DE_ALMACEN'];
const commercial: readonly Role[] = [...managers, 'REPRESENTANTE_DE_VENTAS'];
const f = (key: string, label: string, extra: Partial<CatalogField> = {}): CatalogField => ({ key, label, ...extra });
const c = (key: string, label: string): CatalogColumn => ({ key, label });
export const CATALOGS: Record<CatalogKind, CatalogConfig> = {
  clientes: {
    title: 'Clientes', singular: 'cliente', id: 'idCliente', evidence: 'CU-002 · RF-06 · RNF-19–23',
    description: 'Consulta clientes y registra los datos necesarios para una orden de venta.', readRoles: commercial, writeRoles: commercial,
    fields: [f('ruc', 'RUC', { required: true, pattern: '^\\d{11}$', help: '11 dígitos.' }), f('dni', 'DNI', { required: true, pattern: '^\\d{8}$', help: '8 dígitos.' }), f('nombre', 'Nombre', { required: true }), f('apellido', 'Apellido', { required: true }), f('razonSocial', 'Razón social', { required: true }), f('distrito', 'Distrito'), f('direccion', 'Dirección', { required: true }), f('referencia', 'Referencia'), f('telefono', 'Teléfono', { required: true })],
    columns: [c('razonSocial', 'Razón social'), c('ruc', 'RUC'), c('dni', 'DNI'), c('nombre', 'Nombre'), c('apellido', 'Apellido'), c('distrito', 'Distrito'), c('direccion', 'Dirección'), c('telefono', 'Teléfono'), c('estado', 'Estado')],
  },
  productos: {
    title: 'Productos e inventario', singular: 'producto', id: 'idProducto', evidence: 'CU-002 / CU-004 · RF-07, RF-10, RF-15 · RNF-24',
    description: 'Consulta stock y ubicaciones informados por el almacén. El alta registra un producto nuevo; no ajusta inventario existente.', readRoles: ROLES.filter(r => r !== 'CHOFER_DE_REPARTO'), writeRoles: managers,
    fields: [f('codigoGtin', 'Código GTIN', { required: true }), f('nombre', 'Nombre', { required: true }), f('descripcion', 'Descripción'), f('categoria', 'Categoría'), f('unidadMedida', 'Unidad de medida'), f('peso', 'Peso', { type: 'number' }), f('precio', 'Precio (S/)', { type: 'number', required: true }), f('stockMinimo', 'Stock mínimo', { type: 'number', required: true, integer: true }), f('stockDisponible', 'Stock inicial disponible', { type: 'number', required: true, integer: true }), f('ubicacionPasillo', 'Pasillo'), f('ubicacionEstante', 'Estante'), f('ubicacionNivel', 'Nivel')],
    columns: [c('codigoGtin', 'GTIN'), c('nombre', 'Producto'), c('categoria', 'Categoría'), c('precio', 'Precio (S/)'), c('stockDisponible', 'Disponible'), c('stockReservado', 'Reservado'), c('stockFisico', 'Físico informado'), c('estadoStock', 'Disponibilidad'), c('ubicacionPasillo', 'Pasillo'), c('ubicacionEstante', 'Estante'), c('ubicacionNivel', 'Nivel')],
  },
  usuarios: {
    title: 'Usuarios', singular: 'usuario', id: 'idUsuario', evidence: 'RF-03, RF-04 · Apoyo a CU-003',
    description: 'Registra y actualiza personal según tus permisos. La desactivación conserva el historial y protege las asignaciones pendientes.', readRoles: managers, writeRoles: managers,
    fields: [f('nombre', 'Nombre', { required: true, maxLength: 100 }), f('apellido', 'Apellido', { required: true, maxLength: 100 }), f('dni', 'DNI', { required: true, pattern: '^\\d{8}$', help: '8 dígitos.' }), f('email', 'Correo electrónico', { required: true, type: 'email', maxLength: 150 }), f('username', 'Usuario', { required: true, maxLength: 50 }), f('password', 'Contraseña inicial', { required: true, type: 'password', pattern: '^(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$', help: 'Mínimo 8 caracteres, una mayúscula, un número y un símbolo @$!%*?&. Solo letras sin acentos, números y esos símbolos.' }), f('rol', 'Rol', { required: true, type: 'role' })],
    columns: [c('username', 'Usuario'), c('nombre', 'Nombre'), c('apellido', 'Apellido'), c('email', 'Correo'), c('rol', 'Rol'), c('estado', 'Estado')],
  },
  camiones: {
    title: 'Camiones', singular: 'camión', id: 'idCamion', evidence: 'CU-006 · RF-29',
    description: 'Consulta la flota y registra vehículos. La asignación de pedidos se realiza en el módulo de despacho.', readRoles: [...managers, 'OPERARIO_DE_DESPACHO'], writeRoles: managers,
    fields: [f('placa', 'Placa', { required: true, pattern: '^[A-Z0-9]{3}-[0-9]{3}$', help: 'Formato ABC-123, en mayúsculas.' }), f('marca', 'Marca', {maxLength:50}), f('modelo', 'Modelo', {maxLength:50}), f('capacidadMaximaKg', 'Capacidad máxima (kg)', { type: 'number' }), f('capacidadMaximaBultos', 'Capacidad máxima (bultos)', { type: 'number', integer: true }), f('idConductor', 'Conductor', { type: 'driver', help: 'Opcional. Selecciona un chofer registrado y activo.' })],
    columns: [c('placa', 'Placa'), c('marca', 'Marca'), c('modelo', 'Modelo'), c('capacidadMaximaKg', 'Capacidad (kg)'), c('capacidadMaximaBultos', 'Bultos'), c('nombreConductor', 'Conductor'), c('estado', 'Estado')],
  },
};

