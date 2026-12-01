import {TestBed} from '@angular/core/testing';
import {signal} from '@angular/core';
import {Subject} from 'rxjs';
import {DeliveryConfirmation} from './delivery-confirmation';
import {EntregaApi,DeliveryResult} from './entrega-api';
import {AuthService} from '../../../core/auth/auth-service';
import {Order} from '../compartido/operaciones.models';
describe('CU008 confirmación de entrega',()=>{
 function setup(role='CHOFER_DE_REPARTO',state='Despachado'){
  const response=new Subject<DeliveryResult>();const api={confirm:vi.fn(()=>response)};
  TestBed.configureTestingModule({providers:[{provide:EntregaApi,useValue:api},{provide:AuthService,useValue:{session:signal({rol:role})}}]});
  const fixture=TestBed.createComponent(DeliveryConfirmation);fixture.componentRef.setInput('order',{idOrden:3,numeroOrden:'PRUEBA',estado:state} as Order);fixture.detectChanges();
  return {fixture,page:fixture.componentInstance,api,response};
 }
 it('requiere DNI y receptor en total',()=>{const {page,api}=setup();page.review();page.confirm();expect(api.confirm).not.toHaveBeenCalled();expect(page.error()).toContain('DNI');});
 it('requiere motivo para rechazo y elimina datos de receptor no aplicables',()=>{const {page,api}=setup();page.form.patchValue({tipo:'Rechazada',dniReceptor:'12345678',nombreReceptor:'Anterior'});page.review();expect(page.reviewing()).toBe(false);page.form.controls.motivoNoEntrega.setValue('Cliente ausente');page.review();page.confirm();expect(api.confirm).toHaveBeenCalledWith(3,{tipo:'Rechazada',dniReceptor:'',nombreReceptor:'',motivoNoEntrega:'Cliente ausente',descripcionNoEntrega:''});});
 it('exige revisión y evita doble envío',()=>{const {page,api}=setup();page.form.patchValue({dniReceptor:'12345678',nombreReceptor:'Prueba'});page.confirm();expect(api.confirm).not.toHaveBeenCalled();page.review();page.confirm();page.confirm();expect(api.confirm).toHaveBeenCalledTimes(1);});
 it('no habilita una orden ya entregada',()=>{const {page,api}=setup('CHOFER_DE_REPARTO','Entregado');page.form.patchValue({dniReceptor:'12345678',nombreReceptor:'Prueba'});page.review();page.confirm();expect(api.confirm).not.toHaveBeenCalled();});
 it('no permite ventas aunque invoque el método',()=>{const {page,api}=setup('REPRESENTANTE_DE_VENTAS');page.form.patchValue({dniReceptor:'12345678',nombreReceptor:'Prueba'});page.review();page.confirm();expect(api.confirm).not.toHaveBeenCalled();});
 it('tras respuesta incierta exige consultar antes de repetir',()=>{const {page,api,response}=setup();page.form.patchValue({dniReceptor:'12345678',nombreReceptor:'Prueba'});page.review();page.confirm();response.error(new Error('red'));page.review();page.confirm();expect(page.uncertain()).toBe(true);expect(api.confirm).toHaveBeenCalledTimes(1);});
 it('solicita consulta después de éxito sin fabricar estado local',()=>{const {page,response}=setup();const refresh=vi.fn();page.refreshRequested.subscribe(refresh);page.form.patchValue({dniReceptor:'12345678',nombreReceptor:'Prueba'});page.review();page.confirm();response.next({idEntrega:1} as DeliveryResult);expect(refresh).toHaveBeenCalledTimes(1);expect(page.order().estado).toBe('Despachado');expect(page.saved()).toBe(true);});
});

