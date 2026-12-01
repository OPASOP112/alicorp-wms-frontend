// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface EntregaConfirmacionRequestDTO {
  tipo: string;
  dniReceptor?: string | null;
  nombreReceptor?: string | null;
  ubicacionGps?: string | null;
  motivoNoEntrega?: string | null;
  descripcionNoEntrega?: string | null;
  firmaDigital?: string | null;
}

export interface EntregaResponseDTO {
  idEntrega: number;
  idOrden: number;
  numeroOrden: string;
  idRuta: number;
  idRepartidor: number;
  nombreRepartidor: string;
  tipo: string;
  dniReceptor: string | null;
  nombreReceptor: string | null;
  fechaEntrega: string;
  ubicacionGps: string | null;
  motivoNoEntrega: string | null;
  descripcionNoEntrega: string | null;
  firmaDigital: string | null;
  estado: string;
}
