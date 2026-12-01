import type {ReporteProductividadResponseDTO} from './api.models';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
export type ProductividadReporte = ReporteProductividadResponseDTO;
export interface ProductividadFiltros { idOperario: number | null; fechaInicio: string; fechaFin: string; }
@Injectable({ providedIn: 'root' })
export class ReportesApi {
  private readonly http = inject(HttpClient);
  consultar(filtros: ProductividadFiltros) {
    let params = new HttpParams();
    if (filtros.idOperario !== null) params = params.set('idOperario', filtros.idOperario);
    if (filtros.fechaInicio) params = params.set('fechaInicio', filtros.fechaInicio);
    if (filtros.fechaFin) params = params.set('fechaFin', filtros.fechaFin);
    return this.http.get<ProductividadReporte[]>('/api/reportes/productividad', { params });
  }
}


