import {inject,Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {PlanRepartoRequestDTO,ParadaRepartoResponseDTO,PedidoRutaResponseDTO} from './api.models';
@Injectable({providedIn:'root'})
export class PlanRutaApi {
 private readonly http=inject(HttpClient);
 pendingTruck(id:number){return this.http.get<PedidoRutaResponseDTO[]>(`/api/reparto/camiones/${id}/pedidos-planificables`);}
 stops(){return this.http.get<ParadaRepartoResponseDTO[]>('/api/reparto/paradas');}
 plan(request:PlanRepartoRequestDTO){return this.http.post<ParadaRepartoResponseDTO[]>('/api/reparto/rutas',request);}
}
