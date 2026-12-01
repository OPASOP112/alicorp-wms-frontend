import type {CargaBultoResponseDTO,CargaBultoRequestDTO} from './api.models';
import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Waybill} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class DespachoApi {
 loadManifest(id: number) {return this.http.get<CargaBultoResponseDTO[]>(`/api/despacho/camiones/${id}/carga`);}
 loadPackage(id: number, request: CargaBultoRequestDTO) {return this.http.post<CargaBultoResponseDTO>(`/api/despacho/camiones/${id}/cargar`,request);}
 private readonly http = inject(HttpClient);
 dispatch(id: number) { return this.http.post<Waybill>(`/api/despacho/${id}/salida`, {}); }
 waybill(id: number) { return this.http.get<Waybill>(`/api/despacho/${id}/guia`); }
 waybillPdf(id: number) { return this.http.get(`/api/despacho/${id}/guia/pdf`, {responseType: 'blob'}); }
}

