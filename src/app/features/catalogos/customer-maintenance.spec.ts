import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of} from 'rxjs';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
import {ClienteResponseDTO} from './api.models';
const customer: ClienteResponseDTO={idCliente:1,ruc:'20123456789',dni:'12345678',nombre:'PRUEBA',apellido:'PRUEBA',razonSocial:'PRUEBA',distrito:'Lima',direccion:'PRUEBA',referencia:'Cerca del parque',telefono:'999999999',estado:true,fechaRegistro:null};
describe('Edición y desactivación de clientes',()=>{
 function setup(){const api={page:vi.fn(()=>of({contenido:[customer],numeroPagina:0,tamanoPagina:15,totalRegistros:1,totalPaginas:1})),list:vi.fn(()=>of([customer])),create:vi.fn(()=>of(customer)),updateCustomer:vi.fn(()=>of(customer)),deactivateCustomer:vi.fn(()=>of({...customer,estado:false}))};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'clientes'}}}},{provide:AuthService,useValue:{session:()=>({rol:'ADMINISTRADOR'})}},{provide:CatalogApi,useValue:api}]});return {page:TestBed.createComponent(CatalogPage).componentInstance,api};}
 it('precarga referencia y actualiza el mismo ID sin crear otro cliente',()=>{const {page,api}=setup();page.editRecord(customer);expect(page.form.controls['referencia'].value).toBe('Cerca del parque');page.form.controls['direccion'].setValue('Nueva dirección');page.submit();expect(api.updateCustomer).toHaveBeenCalledWith(1,expect.objectContaining({direccion:'Nueva dirección',referencia:'Cerca del parque'}));expect(api.create).not.toHaveBeenCalled();});
 it('requiere confirmación explícita para desactivar',()=>{const {page,api}=setup();page.requestDeactivation(customer);expect(api.deactivateCustomer).not.toHaveBeenCalled();page.confirmDeactivation();expect(api.deactivateCustomer).toHaveBeenCalledWith(1);});
 it('no edita ni desactiva un registro ya inactivo',()=>{const {page,api}=setup();page.editRecord({...customer,estado:false});page.requestDeactivation({...customer,estado:false});page.confirmDeactivation();expect(page.editing()).toBe(false);expect(api.deactivateCustomer).not.toHaveBeenCalled();});
});
