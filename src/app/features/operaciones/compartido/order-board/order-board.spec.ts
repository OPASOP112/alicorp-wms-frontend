import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderBoard } from './order-board';
import {PedidosApi} from '../../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from '../catalogos-consulta-api';
import {AsignacionPickingApi} from '../../asignar-picking/asignacion-picking-api';
import {PickingApi} from '../../ejecutar-picking/picking-api';
import {ConsolidacionApi} from '../../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../../despachar-pedido/despacho-api';
import { Order } from '../operaciones.models';
const row:Order={ idUsuarioVentas:null,nombreUsuarioVentas:null,fechaConfirmacion:null,fechaEntregaEstimada:null,fechaEntregaReal:null,idOrden:1,numeroOrden:'PRUEBA-1',idCliente:1,razonSocialCliente:'Cliente Prueba',nombreCliente:null,montoTotal:10,estado:'Confirmado',prioridad:null,observaciones:null,fechaOrden:null,detalles:[]};
describe('Bandejas: carga y filtros',()=>{
 function setup(){const data=new BehaviorSubject({title:'Ventas',base:'/ventas/pedidos'});const requests:Subject<Order[]>[]=[];const api={orders:vi.fn(()=>{const r=new Subject<Order[]>();requests.push(r);return r;})};TestBed.configureTestingModule({providers:[provideRouter([]),{provide:ActivatedRoute,useValue:{snapshot:{data:data.value},data}},{provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api}]});const fixture=TestBed.createComponent(OrderBoard);return {fixture,page:fixture.componentInstance,requests,data};}
 it('ignora respuesta tardía de una consulta anterior',()=>{const {page,requests}=setup();page.load();requests[1].next([{...row,idOrden:2}]);requests[0].next([row]);expect(page.orders()[0].idOrden).toBe(2);});
 it('vacía datos anteriores durante la recarga',()=>{const {page,requests}=setup();requests[0].next([row]);page.load();expect(page.orders()).toEqual([]);expect(page.loading()).toBe(true);});
 it('recupera la lista después de error',()=>{const {page,requests}=setup();requests[0].error(new HttpErrorResponse({status:500}));expect(page.error()).not.toBe('');page.load();requests[1].next([row]);expect(page.error()).toBe('');expect(page.orders()).toHaveLength(1);});
 it('reinicia filtros al cambiar de módulo',()=>{const {page,data}=setup();page.query.set('cliente');page.state.set('Confirmado');data.next({title:'Almacén',base:'/almacen/ordenes'});expect(page.query()).toBe('');expect(page.state()).toBe('');});
 it('limpia un estado que ya no existe en el resultado actualizado',()=>{const {page,requests}=setup();requests[0].next([row]);page.state.set('Confirmado');page.load();requests[1].next([{...row,estado:'Camión Asignado'}]);expect(page.state()).toBe('');expect(page.filtered()).toHaveLength(1);});
 it('combina búsqueda y estado',()=>{const {page,requests}=setup();requests[0].next([row,{...row,idOrden:2,estado:'Borrador'}]);page.query.set('CLIENTE');page.state.set('Borrador');expect(page.filtered().map(o=>o.idOrden)).toEqual([2]);});
 it('cancela consulta al abandonar pantalla',()=>{const {fixture,requests}=setup();fixture.destroy();expect(requests[0].observed).toBe(false);});
});


