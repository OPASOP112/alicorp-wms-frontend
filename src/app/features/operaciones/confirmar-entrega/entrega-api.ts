import type {EntregaConfirmacionRequestDTO, EntregaResponseDTO} from './api.models';
import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
export interface DeliveryRequest extends EntregaConfirmacionRequestDTO {
 tipo: 'Total' | 'Rechazada'; dniReceptor: string; nombreReceptor: string; motivoNoEntrega: string; descripcionNoEntrega: string;
}
export type DeliveryResult = EntregaResponseDTO;
@Injectable({providedIn:'root'})
export class EntregaApi {
 private readonly http = inject(HttpClient);
 confirm(id: number, request: DeliveryRequest) {
  return this.http.post<DeliveryResult>(`/api/entrega/${id}/confirmar`, request);
 }
}

