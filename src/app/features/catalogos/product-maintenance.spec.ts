import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of} from 'rxjs';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
import {ProductoResponseDTO} from './api.models';
const product:ProductoResponseDTO={idProducto:1,codigoGtin:'PRUEBA-CODIGO',nombre:'PRUEBA',descripcion:null,categoria:null,unidadMedida:null,precio:5,peso:3.25,stockMinimo:0,estado:true,stockDisponible:10,stockReservado:0,stockFisico:10,ubicacionPasillo:'A',ubicacionEstante:'1',ubicacionNivel:'1',estadoStock:'DISPONIBLE'};
describe('Mantenimiento de producto',()=>{
 function setup(role='ADMINISTRADOR'){const api={page:vi.fn(()=>of({contenido:[product],numeroPagina:0,tamanoPagina:15,totalRegistros:1,totalPaginas:1})),list:()=>of([product]),create:vi.fn(),updateProduct:vi.fn(()=>of(product)),deactivateProduct:vi.fn(()=>of({...product,estado:false}))};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'productos'}}}},{provide:AuthService,useValue:{session:()=>({rol:role})}},{provide:CatalogApi,useValue:api}]});return {page:TestBed.createComponent(CatalogPage).componentInstance,api};}
 it('conserva peso y stock al enviar edición del producto existente',()=>{const {page,api}=setup();page.editRecord(product);expect(page.form.controls['peso'].value).toBe(3.25);page.form.controls['nombre'].setValue('PRUEBA EDITADA');page.submit();expect(api.updateProduct).toHaveBeenCalledWith(1,expect.objectContaining({peso:3.25,stockDisponible:10,nombre:'PRUEBA EDITADA'}));expect(api.create).not.toHaveBeenCalled();});
 it('ventas no puede editar ni desactivar productos',()=>{const {page,api}=setup('REPRESENTANTE_DE_VENTAS');page.editRecord(product);page.requestDeactivation(product);page.confirmDeactivation();expect(page.editing()).toBe(false);expect(api.deactivateProduct).not.toHaveBeenCalled();});
});
