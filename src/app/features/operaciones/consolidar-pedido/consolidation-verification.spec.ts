import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {Packing} from './packing';
import {ConsolidacionApi} from './consolidacion-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
describe('Verificación de consolidación',()=>{
 const order={idOrden:1,estado:'En Consolidación'};
 function setup(){const api={verification:vi.fn(()=>of([{idProducto:2,nombreProducto:'PRUEBA',codigoGtin:'0123',cantidadSolicitada:3,cantidadVerificada:0}])),scan:vi.fn(()=>of([{idProducto:2,nombreProducto:'PRUEBA',codigoGtin:'0123',cantidadSolicitada:3,cantidadVerificada:3}])),pack:vi.fn()};TestBed.configureTestingModule({providers:[{provide:ConsolidacionApi,useValue:api},{provide:PedidosApi,useValue:{orders:()=>of([order])}}]});return {page:TestBed.createComponent(Packing).componentInstance,api};}
 it('bloquea empaquetado sin confirmación completa',()=>{const {page,api}=setup();page.select(page.orders()[0]);page.form.patchValue({pesoTotal:2,checked:true});page.save();expect(api.pack).not.toHaveBeenCalled();expect(page.error()).toContain('Confirma todos');});
 it('confirma el producto elegido y registra el lote mediante el endpoint existente',()=>{const {page,api}=setup();page.select(page.orders()[0]);page.scanQuantity.setValue(3);page.confirmVerification();expect(api.scan).toHaveBeenCalledWith(1,{codigo:'0123',cantidad:3,cantidadEsperada:0});expect(page.fullyVerified()).toBe(true);});
 it('rechaza confirmar más unidades que las pendientes antes de llamar a la API',()=>{const {page,api}=setup();page.select(page.orders()[0]);page.scanQuantity.setValue(4);page.confirmVerification();expect(api.scan).not.toHaveBeenCalled();expect(page.error()).toContain('entre 1 y 3');});
});
