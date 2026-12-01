// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface LogAuditoriaResponseDTO {
  idLog: number;
  idUsuario: number | null;
  accion: string | null;
  entidadAfectada: string | null;
  idEntidad: number | null;
  estadoAnterior: string | null;
  estadoNuevo: string | null;
  fechaHora: string | null;
  direccionIp: string | null;
  dispositivo: string | null;
  observaciones: string | null;
}
