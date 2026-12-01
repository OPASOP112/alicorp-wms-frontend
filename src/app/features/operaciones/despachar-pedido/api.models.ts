// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface GuiaRemisionResponseDTO {
  idGrr: number;
  idOrden: number;
  numeroOrden: string;
  numeroGrr: string;
  codigoUnicoVerificacion: string;
  fechaEmision: string;
  horaEmision: string;
  idCamion: number;
  placaCamion: string;
  nombreConductor: string;
  dniConductor: string;
  puntoPartida: string;
  puntoLlegada: string;
  montoTotal: number;
  estado: string;
  rutaPdf: string | null;
}

export interface CargaBultoRequestDTO {
  codigoBulto: string;
}

export interface CargaBultoResponseDTO {
  idBulto: number;
  idOrden: number;
  numeroOrden: string;
  codigoBulto: string;
  idCamion: number;
  cargado: boolean;
  fechaCarga: string | null;
}
