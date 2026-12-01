import type {PickingScanRequestDTO} from './api.models';
import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {IncidenceRequest, IncidenceResult, PickingTask} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class PickingApi {
 private readonly http = inject(HttpClient);
 scan(id: number, request: PickingScanRequestDTO) { return this.http.post<PickingTask>(`/api/picking/tareas/${id}/escanear`, request); }
 tasks() { return this.http.get<PickingTask[]>('/api/picking/tareas'); }
 finishTask(id: number) { return this.http.post<PickingTask>(`/api/picking/tareas/${id}/finalizar`, {}); }
 incidence(id: number, request: IncidenceRequest) { return this.http.post<IncidenceResult>(`/api/picking/tareas/${id}/incidencia`, request); }
}

