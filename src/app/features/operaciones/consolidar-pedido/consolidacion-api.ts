import type {ConsolidacionScanRequestDTO,VerificacionProductoResponseDTO} from './api.models';
import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {PackageRequest, PackageResult} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class ConsolidacionApi {
 private readonly http = inject(HttpClient);
 verification(id: number) { return this.http.get<VerificacionProductoResponseDTO[]>(`/api/consolidacion/${id}/verificacion`); }
 scan(id: number, request: ConsolidacionScanRequestDTO) { return this.http.post<VerificacionProductoResponseDTO[]>(`/api/consolidacion/${id}/escanear`, request); }
 labels(id: number) { return this.http.get<PackageResult[]>(`/api/consolidacion/${id}/bultos`); }
 pack(id: number, request: PackageRequest) { return this.http.post<PackageResult>(`/api/consolidacion/${id}/empaquetar`, request); }
}

