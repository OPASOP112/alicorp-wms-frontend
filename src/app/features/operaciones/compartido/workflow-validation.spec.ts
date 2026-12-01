import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { Packing } from '../consolidar-pedido/packing';
import { TruckAssignment } from '../asignar-camion/truck-assignment';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from './catalogos-consulta-api';
import {AsignacionPickingApi} from '../asignar-picking/asignacion-picking-api';
import {PickingApi} from '../ejecutar-picking/picking-api';
import {ConsolidacionApi} from '../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../despachar-pedido/despacho-api';
import { CatalogApi } from '../../catalogos/catalog-api';
import { Order } from './operaciones.models';
const order:Order={ idUsuarioVentas:null,nombreUsuarioVentas:null,fechaConfirmacion:null,fechaEntregaEstimada:null,fechaEntregaReal:null,idOrden:1,numeroOrden:'TEST-1',estado:'En Consolidación',detalles:[],idCliente:1,razonSocialCliente:'Prueba',nombreCliente:null,montoTotal:0,prioridad:null,observaciones:null,fechaOrden:null};
describe('Consolidación y transporte: reglas de interfaz',()=>{
 function packing(){const response=new Subject<unknown>();const api={orders:vi.fn(()=>of([order,{...order,idOrden:2,estado:'Confirmado'}])),verification:vi.fn(()=>of([{idProducto:3,nombreProducto:"PRUEBA",codigoGtin:"0123",cantidadSolicitada:1,cantidadVerificada:1}])),pack:vi.fn(()=>response)};TestBed.configureTestingModule({providers:[{provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api}]});return {page:TestBed.createComponent(Packing).componentInstance,api,response};}
 it('consolidación muestra sólo estados compatibles',()=>{const {page}=packing();expect(page.orders().map(o=>o.idOrden)).toEqual([1]);});
 it('rechaza peso cero y revisión sin confirmar',()=>{const {page,api}=packing();page.select(order);page.save();page.form.patchValue({pesoTotal:2});page.save();expect(api.pack).not.toHaveBeenCalled();});
 it('rechaza peso infinito incluso con revisión confirmada',()=>{const {page,api}=packing();page.select(order);page.form.patchValue({pesoTotal:Infinity,checked:true});page.save();expect(api.pack).not.toHaveBeenCalled();});
 it('limpia selección al actualizar',()=>{const {page}=packing();page.select(order);page.load();expect(page.selected()).toBeNull();});
 it('impide seleccionar órdenes fuera de la cola',()=>{const {page}=packing();page.select({...order,idOrden:99});expect(page.selected()).toBeNull();});
 it('impide empaquetar dos veces durante el envío',()=>{const {page,api}=packing();page.select(order);page.form.patchValue({pesoTotal:2,checked:true});page.save();page.save();expect(api.pack).toHaveBeenCalledTimes(1);});
 function trucks(){const response=new Subject<unknown>();const api={orders:()=>of([{...order,estado:'Listo para Despacho'}]),assignTruck:vi.fn(()=>response)};const catalog={list:()=>of([{idCamion:3,placa:'ABC-123',estado:'Disponible',idConductor:4},{idCamion:5,estado:'Disponible',idConductor:null},{idCamion:6,estado:'En Ruta',idConductor:4}])};TestBed.configureTestingModule({providers:[{provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api},{provide:CatalogApi,useValue:catalog}]});return {page:TestBed.createComponent(TruckAssignment).componentInstance,api,response};}
 it('ofrece sólo camiones disponibles',()=>{const {page}=trucks();expect(page.trucks().map(t=>t.idCamion)).toEqual([3,5]);});
 it('rechaza una orden fuera de la cola',()=>{const {page}=trucks();page.toggle(99);expect(page.selected()).toEqual([]);});
 it('rechaza turno y ruta de espacios',()=>{const {page,api}=trucks();page.toggle(1);page.form.patchValue({idCamion:3,turno:' ',ruta:' '});page.review();page.save();expect(api.assignTruck).not.toHaveBeenCalled();});
 it('invalida revisión si cambia selección',()=>{const {page}=trucks();page.toggle(1);page.form.patchValue({idCamion:3,turno:'Mañana',ruta:'Prueba'});page.review();expect(page.reviewing()).toBe(true);page.toggle(1);expect(page.reviewing()).toBe(false);});
 it('revalida disponibilidad antes de enviar',()=>{const {page,api}=trucks();page.toggle(1);page.form.patchValue({idCamion:3,turno:'Mañana',ruta:'Prueba'});page.review();page.trucks.set([]);page.save();expect(api.assignTruck).not.toHaveBeenCalled();});
 it('bloquea doble asignación pendiente',()=>{const {page,api}=trucks();page.toggle(1);page.form.patchValue({idCamion:3,turno:'Mañana',ruta:'Prueba'});page.review();page.save();page.save();expect(api.assignTruck).toHaveBeenCalledTimes(1);});
});



