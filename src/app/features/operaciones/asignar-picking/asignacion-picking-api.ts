import type {AsignacionPickingRequestDTO} from './api.models';
import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {PickingAssignmentResult} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class AsignacionPickingApi {
 private readonly http = inject(HttpClient);
 assignment(id: number) { return this.http.get<PickingAssignmentResult>(`/api/ordenes/${id}/asignacion-picking`); }
 reassignPicking(id: number, idOperarioPicking: number) { return this.http.post<PickingAssignmentResult>(`/api/ordenes/${id}/reasignar-picking`, {idOperarioPicking} satisfies AsignacionPickingRequestDTO); }
 assignPicking(id: number, idOperarioPicking: number) { return this.http.post<PickingAssignmentResult>(`/api/ordenes/${id}/asignar-picking`, {idOperarioPicking} satisfies AsignacionPickingRequestDTO); }
}


