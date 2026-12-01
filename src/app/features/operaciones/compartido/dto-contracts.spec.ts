import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
import {PickingApi} from '../ejecutar-picking/picking-api';
import {EntregaApi} from '../confirmar-entrega/entrega-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from './catalogos-consulta-api';

describe('DTO completos: contratos opcionales y respuestas',()=>{
 let http:HttpTestingController;
 beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});http=TestBed.inject(HttpTestingController);});
 afterEach(()=>http.verify());
 it('envía incidencias detalladas sin perder producto ni descripción',()=>{
  const body={tipoIncidenciaGeneral:'Faltante',detalles:[{idProducto:1002,tipoIncidencia:'Faltante',descripcionDetalle:'PRUEBA'}]};
  TestBed.inject(PickingApi).incidence(3,body).subscribe();
  const req=http.expectOne('/api/picking/tareas/3/incidencia');expect(req.request.body).toEqual(body);req.flush({});
 });
 it('representa GPS y firma opcionales sin exigirlos al formulario',()=>{
  const body={tipo:'Total' as const,dniReceptor:'00000001',nombreReceptor:'PRUEBA',motivoNoEntrega:'',descripcionNoEntrega:'',ubicacionGps:'-12,-77',firmaDigital:'PRUEBA'};
  TestBed.inject(EntregaApi).confirm(3,body).subscribe();const req=http.expectOne('/api/entrega/3/confirmar');expect(req.request.body).toEqual(body);req.flush({});
 });
 it('conserva identidad y fechas recibidas del pedido sin transformación',()=>{
  const body={idOrden:3,idUsuarioVentas:8,nombreUsuarioVentas:'PRUEBA',fechaConfirmacion:'2026-11-01T10:00:00',fechaEntregaEstimada:null,fechaEntregaReal:null};
  const receive=vi.fn();TestBed.inject(PedidosApi).order(3).subscribe(receive);http.expectOne('/api/ordenes/3').flush(body);expect(receive).toHaveBeenCalledWith(body);
 });
 it('consulta clientes con DTO completo conservando dirección y teléfono',()=>{
  const body=[{idCliente:1,direccion:'PRUEBA',telefono:'000000000',fechaRegistro:null}];const receive=vi.fn();TestBed.inject(CatalogosConsultaApi).customers().subscribe(receive);http.expectOne((req)=>req.url==='/api/clientes/pagina').flush(body);expect(receive).toHaveBeenCalledWith(body);
 });
});

