// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
import type {ProductoDTO} from '../../catalogos/api.models';
export interface DetalleOrdenRequestDTO {
  producto?: ProductoDTO | null;
  idProducto?: number | null;
  cantidad: number;}

export interface DetalleOrdenResponseDTO {
  idDetalle: number;
  idProducto: number;
  nombreProducto: string;
  codigoGtin: string;
  cantidadSolicitada: number;
  precioUnitario: number;
  subtotal: number;
}

export interface OrdenRequestDTO {
  idCliente: number;
  /** Compatibility field; Angular must omit it. Identity comes from the authenticated backend session. */
  idUsuarioVentas?: number | null;
  prioridad?: string | null;
  observaciones?: string | null;
  detalles: DetalleOrdenRequestDTO[];
}

export interface OrdenResponseDTO {
  idOrden: number;
  numeroOrden: string;
  idCliente: number;
  razonSocialCliente: string | null;
  nombreCliente: string | null;
  idUsuarioVentas: number | null;
  nombreUsuarioVentas: string | null;
  montoTotal: number;
  estado: string;
  prioridad: string | null;
  observaciones: string | null;
  fechaOrden: string | null;
  fechaConfirmacion: string | null;
  fechaEntregaEstimada: string | null;
  fechaEntregaReal: string | null;
  detalles: DetalleOrdenResponseDTO[];
}




