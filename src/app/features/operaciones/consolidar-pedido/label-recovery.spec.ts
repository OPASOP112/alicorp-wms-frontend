import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {Packing} from './packing';
import {ConsolidacionApi} from './consolidacion-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
describe('Recuperación de etiquetas',()=>{
 function setup(){const api={labels:vi.fn(()=>of([])),pack:vi.fn()};TestBed.configureTestingModule({providers:[{provide:ConsolidacionApi,useValue:api},{provide:PedidosApi,useValue:{orders:()=>of([])}}]});return {api,page:TestBed.createComponent(Packing).componentInstance};}
 it('consulta sin empaquetar y explica pedido sin bultos',()=>{const {page,api}=setup();page.recoverLabels(2);expect(api.labels).toHaveBeenCalledWith(2);expect(api.pack).not.toHaveBeenCalled();expect(page.error()).toContain('no tiene bultos');});
 it('rechaza identificadores inválidos',()=>{const {page,api}=setup();page.recoverLabels(0);page.recoverLabels(1.5);expect(api.labels).not.toHaveBeenCalled();});
 it('no imprime sin etiqueta',()=>{const {page}=setup();const print=vi.spyOn(window,'print').mockImplementation(()=>{});page.printLabel();expect(print).not.toHaveBeenCalled();});
 it('recupera mediante GET tipado',()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});const api=TestBed.inject(ConsolidacionApi),http=TestBed.inject(HttpTestingController);api.labels(2).subscribe();const request=http.expectOne('/api/consolidacion/2/bultos');expect(request.request.method).toBe('GET');request.flush([]);http.verify();});
});
