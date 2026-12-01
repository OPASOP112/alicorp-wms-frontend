import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {NewOrder, Order} from '../compartido/operaciones.models';
@Injectable({providedIn: 'root'})
export class PedidosApi {
 private readonly http = inject(HttpClient);
 orders() { return this.http.get<Order[]>('/api/ordenes'); }
 order(id: number) { return this.http.get<Order>(`/api/ordenes/${id}`); }
 updateDraft(id: number, request: NewOrder) { return this.http.put<Order>(`/api/ordenes/${id}/borrador`, request); }
 confirmDraft(id: number, request: NewOrder) { return this.http.post<Order>(`/api/ordenes/${id}/confirmar`, request); }
 createOrder(request: NewOrder, draft = false) { return this.http.post<Order>(draft ? '/api/ordenes/borrador' : '/api/ordenes', request); }
}

