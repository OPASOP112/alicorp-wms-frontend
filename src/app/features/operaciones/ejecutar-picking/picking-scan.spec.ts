import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {PickingTasks} from './picking-tasks';
import {PickingApi} from './picking-api';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
import {PickingTask} from '../compartido/operaciones.models';
const task:PickingTask={idLista:1,idOrden:2,idAsignacion:3,numeroOrden:'PRUEBA',idProducto:4,nombreProducto:'PRUEBA',codigoGtin:'0123',cantidadSolicitada:2,cantidadRecolectada:0,ubicacionPasillo:'A',ubicacionEstante:'1',ubicacionNivel:'1',estado:'Pendiente',fechaInicio:null,fechaFin:null};
describe('Confirmación manual de picking integrada',()=>{
 function setup(){const api={tasks:()=>of([task]),scan:vi.fn(()=>of({...task,cantidadRecolectada:2})),finishTask:vi.fn()};TestBed.configureTestingModule({providers:[{provide:PickingApi,useValue:api}]});const page=TestBed.createComponent(PickingTasks).componentInstance;page.select(task,'finish');return {page,api};}
 it('confirma la cantidad pendiente con el GTIN de la tarea y refleja la respuesta del servidor',()=>{const {page,api}=setup();page.confirmCollection();expect(api.scan).toHaveBeenCalledWith(1,{codigo:'0123',cantidad:2,cantidadEsperada:0});expect(page.selected()?.cantidadRecolectada).toBe(2);});
 it('envía solo la cantidad que falta cuando ya existe avance',()=>{const {page,api}=setup();page.select({...task,cantidadRecolectada:1},'finish');page.confirmCollection();expect(api.scan).toHaveBeenCalledWith(1,{codigo:'0123',cantidad:1,cantidadEsperada:1});});
 it('no finaliza cantidades incompletas',()=>{const {page,api}=setup();page.finish();expect(api.finishTask).not.toHaveBeenCalled();expect(page.error()).toContain('Confirma todas');});
 it('utiliza el contratoPOSTdeescaneo',()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});const http=TestBed.inject(HttpTestingController);TestBed.inject(PickingApi).scan(1,{codigo:'0123',cantidad:1,cantidadEsperada:0}).subscribe();const request=http.expectOne('/api/picking/tareas/1/escanear');expect(request.request.method).toBe('POST');expect(request.request.body.cantidadEsperada).toBe(0);request.flush({...task,cantidadRecolectada:1});http.verify();});
});
