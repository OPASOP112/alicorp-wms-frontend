// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
import type {OrdenResponseDTO} from '../registrar-pedido/api.models';
export interface AsignacionCamionRequestDTO {
  idCamion: number;
  turno?: string | null;
  ruta?: string | null;
  observaciones?: string | null;
  ordenesIds: number[];
}

export interface AsignacionCamionResponseDTO {
  idAsignacionCamion: number | null;
  idCamion: number | null;
  placaCamion: string | null;
  idEncargado: number | null;
  nombreEncargado: string | null;
  fechaAsignacion: string | null;
  turno: string | null;
  ruta: string | null;
  estado: string | null;
  observaciones: string | null;
  ordenesAsignadas: OrdenResponseDTO[] | null;
}
