import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of,Subject} from 'rxjs';
import {OrderCreate} from './order-create';
import {CatalogosConsultaApi} from '../compartido/catalogos-consulta-api';
import {PedidosApi} from './pedidos-api';
const product={idProducto:1,nombre:'PRUEBA',precio:5,stockDisponible:10,estado:true,codigoGtin:'PRUEBA'};
describe('Actualización de stock seleccionado',()=>{
 function setup(){const api={customers:()=>of([{idCliente:1,razonSocial:'PRUEBA',estado:true}]),products:()=>of([product]),product:vi.fn(()=>of({...product,precio:7,stockDisponible:8})),createOrder:vi.fn()};TestBed.configureTestingModule({providers:[provideRouter([]),{provide:CatalogosConsultaApi,useValue:api},{provide:PedidosApi,useValue:api}]});const page=TestBed.createComponent(OrderCreate).componentInstance;page.form.patchValue({idCliente:1,observaciones:'DATOS A CONSERVAR'});page.add(1,2);return{page,api};}
 it('actualiza precio y saldo conservando cantidades y datos e invalida la revisión anterior',()=>{const{page}=setup();page.review();expect(page.reviewing()).toBe(true);page.refreshSelectedStock();expect(page.lines()[0].quantity).toBe(2);expect(page.total()).toBe(14);expect(page.lines()[0].product.stockDisponible).toBe(8);expect(page.form.controls.observaciones.value).toBe('DATOS A CONSERVAR');expect(page.reviewing()).toBe(false);});
 it('no consulta ni reinicia el formulario mientras se confirma un pedido',()=>{const{page,api}=setup();page.busy.set(true);page.refreshSelectedStock();expect(api.product).not.toHaveBeenCalled();expect(page.lines()[0].quantity).toBe(2);});
 it('evita revisar o confirmar mientras se obtiene el saldo',()=>{const{page,api}=setup();const result=new Subject<typeof product>();api.product.mockReturnValue(result);page.review();page.refreshSelectedStock();page.save(false);expect(api.createOrder).not.toHaveBeenCalled();page.review();expect(page.error()).toContain('Espera');result.next(product);result.complete();expect(page.refreshingStock()).toBe(false);});
});
