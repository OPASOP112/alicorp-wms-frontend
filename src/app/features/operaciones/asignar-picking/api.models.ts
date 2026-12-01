// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
import type {ListaRecoleccionResponseDTO} from '../ejecutar-picking/api.models';
export interface AsignacionPickingRequestDTO {
  idOperarioPicking: number;
}

export interface AsignacionPickingResponseDTO {
  idAsignacion: number | null;
  idOrden: number | null;
  numeroOrden: string | null;
  idOperarioPicking: number | null;
  nombreOperarioPicking: string | null;
  idEncargado: number | null;
  nombreEncargado: string | null;
  fechaAsignacion: string | null;
  fechaFinalizacion: string | null;
  estado: string | null;
  items: ListaRecoleccionResponseDTO[] | null;
}
