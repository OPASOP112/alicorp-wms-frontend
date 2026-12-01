import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of,throwError} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
import {CamionResponseDTO} from './api.models';
const truck:CamionResponseDTO={idCamion:1,placa:'PRU-001',marca:null,modelo:null,capacidadMaximaKg:100,capacidadMaximaBultos:20,idConductor:3,nombreConductor:'PRUEBA',estado:'En Ruta',fechaRegistro:null};
describe('Retorno físico de camión',()=>{
 function setup(role='ADMINISTRADOR'){const api={page:()=>of({contenido:[truck],numeroPagina:0,tamanoPagina:15,totalRegistros:1,totalPaginas:1}),returnTruck:vi.fn((_id:number,_body:{observaciones:string})=>of({...truck,estado:'Disponible'}))};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'camiones'}}}},{provide:AuthService,useValue:{session:()=>({rol:role})}},{provide:CatalogApi,useValue:api}]});return{page:TestBed.createComponent(CatalogPage).componentInstance,api};}
 it('exige observación y confirma mediante el servicio tipado',()=>{const{page,api}=setup();page.requestReturn(truck);page.confirmReturn();expect(api.returnTruck).not.toHaveBeenCalled();page.returnNote.setValue('PRUEBA retorno físico');page.confirmReturn();expect(api.returnTruck).toHaveBeenCalledWith(1,{observaciones:'PRUEBA retorno físico'});expect(page.returningId()).toBeNull();});
 it('despacho no puede registrar retorno y un disponible no muestra la acción',()=>{const{page,api}=setup('OPERARIO_DE_DESPACHO');page.requestReturn(truck);page.returnNote.setValue('PRUEBA');page.confirmReturn();expect(api.returnTruck).not.toHaveBeenCalled();expect(page.canReturn({...truck,estado:'Disponible'})).toBe(false);});
 it('conserva observación ante rechazo del servidor sin fabricar estado disponible',()=>{const{page,api}=setup();api.returnTruck.mockReturnValueOnce(throwError(()=>new HttpErrorResponse({status:400,error:{error:'Hay pedidos rechazados'}})));page.requestReturn(truck);page.returnNote.setValue('PRUEBA');page.confirmReturn();expect(page.returningId()).toBe(1);expect(page.returnNote.value).toBe('PRUEBA');expect(page.error()).toContain('rechazados');expect(page.rows()[0].estado).toBe('En Ruta');});
});
