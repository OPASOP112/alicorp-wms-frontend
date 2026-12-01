import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from './catalogos-consulta-api';
import {AsignacionPickingApi} from '../asignar-picking/asignacion-picking-api';
import {PickingApi} from '../ejecutar-picking/picking-api';
import {ConsolidacionApi} from '../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../despachar-pedido/despacho-api';
describe('Contratos HTTP de operaciones', () => {

  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('crea pedido sin identidad de vendedor suministrada por el navegador', () => {
    TestBed.inject(PedidosApi).createOrder({
        idCliente: 7,
        prioridad: 'Normal',
        observaciones: '',
        detalles: [{ idProducto: 3, cantidad: 2 }],
      })
      .subscribe();
    const req = http.expectOne('/api/ordenes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.idUsuarioVentas).toBeUndefined();
    expect(req.request.body.detalles).toEqual([{ idProducto: 3, cantidad: 2 }]);
    req.flush({ idOrden: 1 });
  });
  it('envía borrador al endpoint específico', () => {
    TestBed.inject(PedidosApi).createOrder(
        {
          idCliente: 7,
          prioridad: '',
          observaciones: '',
          detalles: [{ idProducto: 3, cantidad: 1 }],
        },
        true,
      )
      .subscribe();
    const req = http.expectOne('/api/ordenes/borrador');
    expect(req.request.method).toBe('POST');
    req.flush({ idOrden: 1 });
  });
  it('asigna picking con el ID seleccionado', () => {
    TestBed.inject(AsignacionPickingApi).assignPicking(8, 4).subscribe();
    const req = http.expectOne('/api/ordenes/8/asignar-picking');
    expect(req.request.body).toEqual({ idOperarioPicking: 4 });
    req.flush({});
  });
  it('finaliza sin inventar cantidades ni descontar stock localmente', () => {
    TestBed.inject(PickingApi).finishTask(5).subscribe();
    const req = http.expectOne('/api/picking/tareas/5/finalizar');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({});
  });
  it('empaqueta con peso medido y observaciones', () => {
    TestBed.inject(ConsolidacionApi).pack(8, { pesoTotal: 4.5, observaciones: 'Revisado' }).subscribe();
    const req = http.expectOne('/api/consolidacion/8/empaquetar');
    expect(req.request.body).toEqual({ pesoTotal: 4.5, observaciones: 'Revisado' });
    req.flush({});
  });
  it('envía la lista exacta de órdenes al asignar camión', () => {
    const body = {
      idCamion: 4,
      turno: 'Mañana',
      ruta: 'Lima',
      observaciones: '',
      ordenesIds: [8, 9],
    };
    TestBed.inject(AsignacionCamionApi).assignTruck(body).subscribe();
    const req = http.expectOne('/api/despacho/asignar-camion');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });
  it('confirma salida sin enviar camión ni saldos inventados', () => {
    TestBed.inject(DespachoApi).dispatch(8).subscribe();
    const req = http.expectOne('/api/despacho/8/salida');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ idGrr: 1, idOrden: 8 });
  });
  it('consulta la guía por pedido, sin ruta del servidor ni token en URL', () => {
    TestBed.inject(DespachoApi).waybill(8).subscribe();
    const req = http.expectOne('/api/despacho/8/guia');
    expect(req.request.method).toBe('GET');
    req.flush({ idGrr: 7, idOrden: 8 });
  });
  it('descarga guía como blob por endpoint autenticado', () => {
    TestBed.inject(DespachoApi).waybillPdf(8).subscribe();
    const req = http.expectOne('/api/despacho/8/guia/pdf');
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF'], { type: 'application/pdf' }));
  });
});

