import type { PronosticoDemandaResponseDTO } from './api.models';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

/** Consulta el pronóstico de demanda por producto (analítica ML del backend). */
@Injectable({ providedIn: 'root' })
export class PronosticoApi {
  private readonly http = inject(HttpClient);

  consultar(idProducto: number | null, horizonte: number | null) {
    let params = new HttpParams();
    if (idProducto !== null) params = params.set('idProducto', idProducto);
    if (horizonte !== null) params = params.set('horizonte', horizonte);
    return this.http.get<PronosticoDemandaResponseDTO>('/api/reportes/pronostico', { params });
  }
}
