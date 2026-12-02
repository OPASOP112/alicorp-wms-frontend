import type { PronosticoDemandaResponseDTO } from './api.models';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type ModeloPronostico = 'HOLT_WINTERS' | 'RANDOM_FOREST';

/** Consulta el pronóstico de demanda por producto (series de tiempo y ML del backend). */
@Injectable({ providedIn: 'root' })
export class PronosticoApi {
  private readonly http = inject(HttpClient);

  consultar(
    idProducto: number | null,
    horizonte: number | null,
    modelo: ModeloPronostico = 'HOLT_WINTERS',
  ) {
    let params = new HttpParams();
    if (idProducto !== null) params = params.set('idProducto', idProducto);
    if (horizonte !== null) params = params.set('horizonte', horizonte);
    if (modelo) params = params.set('modelo', modelo);
    return this.http.get<PronosticoDemandaResponseDTO>('/api/reportes/pronostico', { params });
  }
}