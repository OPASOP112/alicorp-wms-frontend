export type {OrdenResponseDTO as Order} from '../registrar-pedido/api.models';
export type {DetalleOrdenResponseDTO as OrderLine} from '../registrar-pedido/api.models';
export type {ListaRecoleccionResponseDTO as PickingTask} from '../ejecutar-picking/api.models';
export type {BultoConsolidadoResponseDTO as PackageResult} from '../consolidar-pedido/api.models';
export type {GuiaRemisionResponseDTO as Waybill} from '../despachar-pedido/api.models';
export type {AsignacionCamionResponseDTO as TruckAssignmentResult} from '../asignar-camion/api.models';
export type {AsignacionPickingResponseDTO as PickingAssignmentResult} from '../asignar-picking/api.models';
export type {IncidenciaResponseDTO as IncidenceResult} from '../ejecutar-picking/api.models';
export type {DetalleIncidenciaResponseDTO as IncidenceDetail} from '../ejecutar-picking/api.models';
export type {OrdenRequestDTO as NewOrder} from '../registrar-pedido/api.models';
export type {AsignacionCamionRequestDTO as TruckAssignmentRequest} from '../asignar-camion/api.models';
export type {BultoConsolidadoRequestDTO as PackageRequest} from '../consolidar-pedido/api.models';
export type {IncidenciaRequestDTO as IncidenceRequest} from '../ejecutar-picking/api.models';
export type {DetalleIncidenciaRequestDTO as IncidenceDetailRequest} from '../ejecutar-picking/api.models';

// Deliberate view projections; HTTP queries use complete catalog DTOs.
import type {ClienteResponseDTO, ProductoResponseDTO} from '../../catalogos/api.models';
export type Customer = Pick<ClienteResponseDTO, 'idCliente'|'ruc'|'dni'|'razonSocial'|'nombre'|'apellido'|'estado'> & Partial<Pick<ClienteResponseDTO, 'direccion'|'telefono'>>;
export type Product = Pick<ProductoResponseDTO, 'idProducto'|'nombre'|'codigoGtin'|'precio'|'stockDisponible'|'estado'> & Partial<Pick<ProductoResponseDTO, 'stockMinimo'|'estadoStock'>>;
