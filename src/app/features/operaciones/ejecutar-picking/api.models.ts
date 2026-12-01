// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface DetalleIncidenciaRequestDTO {
  idProducto: number;
  tipoIncidencia: string;
  descripcionDetalle?: string | null;
}

export interface DetalleIncidenciaResponseDTO {
  idDetalleIncidencia: number | null;
  idIncidencia: number | null;
  idProducto: number | null;
  nombreProducto: string | null;
  tipoIncidencia: string | null;
  descripcionDetalle: string | null;
}

export interface IncidenciaRequestDTO {
  idOrden?: number | null;
  etapa?: string | null;
  tipoIncidenciaGeneral: string;
  descripcion?: string | null;
  observaciones?: string | null;
  detalles?: DetalleIncidenciaRequestDTO[] | null;
}

export interface IncidenciaResponseDTO {
  idIncidencia: number | null;
  idOrden: number | null;
  numeroOrden: string | null;
  idUsuarioReporta: number | null;
  nombreUsuarioReporta: string | null;
  etapa: string | null;
  tipoIncidenciaGeneral: string | null;
  descripcion: string | null;
  fechaRegistro: string | null;
  estado: string | null;
  idUsuarioResuelve: number | null;
  nombreUsuarioResuelve: string | null;
  fechaResolucion: string | null;
  observaciones: string | null;
  detalles: DetalleIncidenciaResponseDTO[] | null;
}

export interface ListaRecoleccionResponseDTO {
  idLista: number;
  idAsignacion: number | null;
  idOrden: number;
  numeroOrden: string;
  idProducto: number;
  nombreProducto: string;
  codigoGtin: string;
  cantidadSolicitada: number;
  cantidadRecolectada: number;
  ubicacionPasillo: string | null;
  ubicacionEstante: string | null;
  ubicacionNivel: string | null;
  estado: string;
  fechaInicio: string | null;
  fechaFin: string | null;
}

export interface PickingScanRequestDTO { codigo: string; cantidad: number; cantidadEsperada: number; }
export interface ResolucionIncidenciaRequestDTO { observaciones: string; }
