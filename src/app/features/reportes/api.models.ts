// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface ReporteProductividadResponseDTO {
  idReporte: number;
  idOperario: number | null;
  nombreOperario: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  pedidosCompletados: number | null;
  tiempoPromedioPorPedido: number | null;
  incidenciasRegistradas: number | null;
  productosRecolectados: number | null;
  fechaGeneracion: string | null;
  idUsuarioGenera: number | null;
  formato: string | null;
}

// Pronóstico de demanda (Series de tiempo y ML Random Forest). Contratos espejo de los DTO Java.
export interface PuntoSerieDTO {
  etiqueta: string;
  fechaInicio: string | null;
  valor: number | null;
  proyectado: boolean;
}

export interface PronosticoProductoDTO {
  idProducto: number;
  codigoGtin: string | null;
  nombre: string | null;
  categoria: string | null;
  unidadMedida: string | null;
  semanasConDemanda: number | null;
  demandaPromedio: number | null;
  pendiente: number | null;
  intercepto: number | null;
  mae: number | null;
  rmse: number | null;
  r2: number | null;
  tendencia: string | null;
  historico: PuntoSerieDTO[];
  proyeccion: PuntoSerieDTO[];
}

export interface PronosticoDemandaResponseDTO {
  modelo?: string;
  periodo: string;
  horizonte: number;
  semanasHistoricas: number;
  desde: string | null;
  hasta: string | null;
  fechaGeneracion: string | null;
  datosSuficientes: boolean;
  mensaje: string;
  productos: PronosticoProductoDTO[];
}