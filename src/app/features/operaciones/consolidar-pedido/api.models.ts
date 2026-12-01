// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface BultoConsolidadoRequestDTO {
  pesoTotal?: number | null;
  observaciones?: string | null;
}

export interface BultoConsolidadoResponseDTO {
  idBulto: number;
  idOrden: number;
  numeroOrden: string;
  codigoBulto: string;
  codigoBarrasBase64: string | null;
  cantidadTotalProductos: number;
  pesoTotal: number;
  idOperarioConsolidacion: number | null;
  nombreOperarioConsolidacion: string | null;
  fechaConsolidacion: string | null;
  estado: string;
  observaciones: string | null;
}

export interface ConsolidacionScanRequestDTO {
  codigo: string;
  cantidad: number;
  cantidadEsperada: number;
}

export interface VerificacionProductoResponseDTO {
  idProducto: number;
  nombreProducto: string;
  codigoGtin: string;
  cantidadSolicitada: number;
  cantidadVerificada: number;
}
