import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map} from 'rxjs/operators';
import type {ClienteResponseDTO, ProductoResponseDTO, PaginaClienteResponseDTO, PaginaProductoResponseDTO} from '../../catalogos/api.models';
@Injectable({providedIn: 'root'})
export class CatalogosConsultaApi {
 private readonly http = inject(HttpClient);
 customers(query = '') {
   return this.http.get<PaginaClienteResponseDTO | ClienteResponseDTO[]>('/api/clientes/pagina', {
     params: { q: query, pagina: 0, tamano: 50 }
   }).pipe(
     map(res => Array.isArray(res) ? res : (res?.contenido ?? []))
   );
 }
 product(id: number) { return this.http.get<ProductoResponseDTO>(`/api/productos/${id}`); }
 products() {
   return this.http.get<PaginaProductoResponseDTO | ProductoResponseDTO[]>('/api/productos/pagina', {
     params: { q: '', pagina: 0, tamano: 50 }
   }).pipe(
     map(res => Array.isArray(res) ? res : (res?.contenido ?? []))
   );
 }
}

