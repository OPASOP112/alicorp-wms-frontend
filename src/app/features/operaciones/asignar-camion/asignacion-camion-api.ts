import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {TruckAssignmentRequest, TruckAssignmentResult} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class AsignacionCamionApi {
 private readonly http = inject(HttpClient);
 assignTruck(request: TruckAssignmentRequest) { return this.http.post<TruckAssignmentResult>('/api/despacho/asignar-camion', request); }
}


