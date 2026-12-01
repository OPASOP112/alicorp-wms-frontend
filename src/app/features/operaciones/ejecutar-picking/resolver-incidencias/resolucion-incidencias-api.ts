import {inject,Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {IncidenciaResponseDTO,ResolucionIncidenciaRequestDTO} from '../api.models';
@Injectable({providedIn:'root'})
export class ResolucionIncidenciasApi {
 private readonly http=inject(HttpClient);
 pending(){return this.http.get<IncidenciaResponseDTO[]>('/api/picking/incidencias/pendientes');}
 resolve(id:number,request:ResolucionIncidenciaRequestDTO){return this.http.post<IncidenciaResponseDTO>(`/api/picking/incidencias/${id}/resolver`,request);}
}
