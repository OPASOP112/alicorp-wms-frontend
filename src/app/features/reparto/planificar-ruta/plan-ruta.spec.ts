import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of} from 'rxjs';
import {PlanRuta} from './plan-ruta';
import {PlanRutaApi} from './plan-ruta-api';
import {CatalogApi} from '../../catalogos/catalog-api';
import {PedidosApi} from '../../operaciones/registrar-pedido/pedidos-api';
import {AuthService} from '../../../core/auth/auth-service';
describe('Ruta de reparto',()=>{
 function setup(role='ADMINISTRADOR'){const api={stops:()=>of([]),pendingTruck:vi.fn(()=>of([])),plan:vi.fn(()=>of([]))};const catalog={list:vi.fn(()=>of([]))};const pedidos={orders:vi.fn(()=>of([]))};TestBed.configureTestingModule({providers:[provideRouter([]),{provide:AuthService,useValue:{session:()=>({rol:role})}},{provide:PlanRutaApi,useValue:api},{provide:CatalogApi,useValue:catalog},{provide:PedidosApi,useValue:pedidos}]});const fixture=TestBed.createComponent(PlanRuta);return{page:fixture.componentInstance,api,catalog,pedidos};}
 it('el chofer no descarga la flota ni pedidos globales y no planifica',()=>{const{page,api,catalog,pedidos}=setup('CHOFER_DE_REPARTO');page.form.patchValue({idCamion:1});page.sequence.set([1]);page.save();expect(catalog.list).not.toHaveBeenCalled();expect(pedidos.orders).not.toHaveBeenCalled();expect(api.plan).not.toHaveBeenCalled();});
 it('permite ordenar las paradas y envía esa secuencia',()=>{const{page,api}=setup();page.form.patchValue({idCamion:2,fechaRuta:'2026-11-10'});page.toggle(1,true);page.toggle(2,true);page.move(1,-1);page.save();expect(api.plan).toHaveBeenCalledWith({idCamion:2,fechaRuta:'2026-11-10',ordenesIds:[2,1]});});
 it('no duplica pedidos al seleccionarlos ni guarda sin camión',()=>{const{page,api}=setup();page.toggle(1,true);page.toggle(1,true);expect(page.sequence()).toEqual([1]);page.save();expect(api.plan).not.toHaveBeenCalled();});
});
