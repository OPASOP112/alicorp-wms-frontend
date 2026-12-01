import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {PickingAssignment} from './picking-assignment';
import {AsignacionPickingApi} from './asignacion-picking-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogApi} from '../../catalogos/catalog-api';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';
describe('Reasignación pendiente',()=>{
 function setup(){const api={assignment:vi.fn(()=>of({idOperarioPicking:7,nombreOperarioPicking:'Anterior'})),reassignPicking:vi.fn(()=>of({})),assignPicking:vi.fn()};TestBed.configureTestingModule({providers:[{provide:AsignacionPickingApi,useValue:api},{provide:PedidosApi,useValue:{orders:()=>of([{idOrden:1,numeroOrden:'PRUEBA',estado:'Asignado a Picking'}])}},{provide:CatalogApi,useValue:{list:()=>of([{idUsuario:8,username:'Nuevo',rol:'OPERARIO_DE_PICKING',estado:true}])}}]});return {page:TestBed.createComponent(PickingAssignment).componentInstance,api};}
 it('consulta el actual y reasigna sin crear otra asignación',()=>{const {page,api}=setup();page.changeMode(true);page.form.patchValue({idOrden:1,idOperarioPicking:8});page.review();expect(page.currentAssignment()?.idOperarioPicking).toBe(7);page.save();expect(api.reassignPicking).toHaveBeenCalledWith(1,8);expect(api.assignPicking).not.toHaveBeenCalled();});
 it('exige revisar otra vez cuando cambian los datos',()=>{const {page,api}=setup();page.changeMode(true);page.form.patchValue({idOrden:1,idOperarioPicking:8});page.review();page.form.controls.idOrden.setValue(0);page.save();expect(api.reassignPicking).not.toHaveBeenCalled();});
 it('consume contratos de consulta y reasignación existentes en Java',()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});const api=TestBed.inject(AsignacionPickingApi),http=TestBed.inject(HttpTestingController);api.assignment(1).subscribe();const get=http.expectOne('/api/ordenes/1/asignacion-picking');expect(get.request.method).toBe('GET');get.flush({});api.reassignPicking(1,8).subscribe();const post=http.expectOne('/api/ordenes/1/reasignar-picking');expect(post.request.method).toBe('POST');expect(post.request.body).toEqual({idOperarioPicking:8});post.flush({});http.verify();});
});
