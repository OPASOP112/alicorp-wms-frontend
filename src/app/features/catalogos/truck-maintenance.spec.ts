import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of} from 'rxjs';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
import {CamionResponseDTO} from './api.models';
const truck:CamionResponseDTO={idCamion:2,placa:'PRU-002',marca:'PRUEBA',modelo:null,capacidadMaximaKg:100,capacidadMaximaBultos:10,idConductor:null,nombreConductor:null,estado:'Disponible',fechaRegistro:null};
describe('Mantenimiento de camiones',()=>{
 function setup(){const api={page:vi.fn(()=>of({contenido:[],numeroPagina:0,tamanoPagina:15,totalRegistros:0,totalPaginas:1})),list:()=>of([]),create:vi.fn(),updateTruck:vi.fn(()=>of(truck)),deactivateTruck:vi.fn(()=>of({...truck,estado:'Inactivo'}))};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'camiones'}}}},{provide:AuthService,useValue:{session:()=>({rol:'ADMINISTRADOR'})}},{provide:CatalogApi,useValue:api}]});return {page:TestBed.createComponent(CatalogPage).componentInstance,api};}
 it('edita el camión sin crear otro ni enviar estado',()=>{const {page,api}=setup();page.editRecord(truck);page.submit();expect(api.updateTruck).toHaveBeenCalledWith(2,{placa:'PRU-002',marca:'PRUEBA',modelo:'',capacidadMaximaKg:100,capacidadMaximaBultos:10,idConductor:null});expect(api.create).not.toHaveBeenCalled();});
 it('bloquea edición y desactivación en ruta',()=>{const {page,api}=setup();const inRoute={...truck,estado:'En Ruta'};page.editRecord(inRoute);page.requestDeactivation(inRoute);page.confirmDeactivation();expect(page.editing()).toBe(false);expect(api.deactivateTruck).not.toHaveBeenCalled();});
 it('desactiva un disponible conservando su identidad',()=>{const {page,api}=setup();page.requestDeactivation(truck);page.confirmDeactivation();expect(api.deactivateTruck).toHaveBeenCalledWith(2);});
});
