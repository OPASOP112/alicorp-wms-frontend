import type {RetornoCamionRequestDTO,PaginaClienteResponseDTO,PaginaProductoResponseDTO,PaginaUsuarioResponseDTO,PaginaCamionResponseDTO,UsuarioUpdateDTO} from './api.models';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CatalogKind, CatalogRequests, CatalogResponses } from './catalog.models';

interface CatalogPages {clientes:PaginaClienteResponseDTO;productos:PaginaProductoResponseDTO;usuarios:PaginaUsuarioResponseDTO;camiones:PaginaCamionResponseDTO;}
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  page<K extends CatalogKind>(kind:K,page:number,query:string,size=15){return this.http.get<CatalogPages[K]>(`/api/${kind}/pagina`,{params:{pagina:page,tamano:size,q:query}});}
  list<K extends CatalogKind>(kind: K) { return this.http.get<CatalogResponses[K][]>(`/api/${kind}`); }
  returnTruck(id:number,request:RetornoCamionRequestDTO){return this.http.post<CatalogResponses['camiones']>(`/api/camiones/${id}/retorno`,request);}
  updateTruck(id: number, request: CatalogRequests['camiones']) {return this.http.put<CatalogResponses['camiones']>(`/api/camiones/${id}`,request);}
  deactivateTruck(id: number) {return this.http.post<CatalogResponses['camiones']>(`/api/camiones/${id}/desactivar`,{});}
  updateUser(id: number, request: UsuarioUpdateDTO) {return this.http.put<CatalogResponses['usuarios']>(`/api/usuarios/${id}`,request);}
  deactivateUser(id: number) {return this.http.post<CatalogResponses['usuarios']>(`/api/usuarios/${id}/desactivar`,{});}
  updateProduct(id: number, request: CatalogRequests['productos']) {return this.http.put<CatalogResponses['productos']>(`/api/productos/${id}`,request);}
  deactivateProduct(id: number) {return this.http.post<CatalogResponses['productos']>(`/api/productos/${id}/desactivar`,{});}
  updateCustomer(id: number, request: CatalogRequests['clientes']) { return this.http.put<CatalogResponses['clientes']>(`/api/clientes/${id}`, request); }
  deactivateCustomer(id: number) { return this.http.post<CatalogResponses['clientes']>(`/api/clientes/${id}/desactivar`, {}); }
  create<K extends CatalogKind>(kind: K, request: CatalogRequests[K]) { return this.http.post<CatalogResponses[K]>(`/api/${kind}`, request); }
}

