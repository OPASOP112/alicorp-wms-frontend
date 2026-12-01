import { signal } from '@angular/core';
import { AuthService, Role } from '../../../core/auth/auth-service';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderDetail } from './order-detail';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from './catalogos-consulta-api';
import {AsignacionPickingApi} from '../asignar-picking/asignacion-picking-api';
import {PickingApi} from '../ejecutar-picking/picking-api';
import {ConsolidacionApi} from '../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../despachar-pedido/despacho-api';
import { Order } from './operaciones.models';
const order: Order = { idUsuarioVentas:null,nombreUsuarioVentas:null,fechaConfirmacion:null,fechaEntregaEstimada:null,fechaEntregaReal:null,
  idOrden: 1,
  numeroOrden: 'PRUEBA',
  idCliente: 1,
  razonSocialCliente: null,
  nombreCliente: null,
  montoTotal: 0,
  estado: 'Confirmado',
  prioridad: null,
  observaciones: null,
  fechaOrden: null,
  detalles: [],
};
describe('Detalle: navegación y respuestas tardías', () => {
  function setup(id = '1') {
    const params = new BehaviorSubject(convertToParamMap({ id }));
    const requests: Subject<Order>[] = [];
    const api = {
      order: vi.fn((_id: number) => {
        const r = new Subject<Order>();
        requests.push(r);
        return r;
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { session: signal(null) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { base: '/ventas/pedidos', notice: '' } },
            paramMap: params,
          },
        },
        {provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api},
      ],
    });
    const fixture = TestBed.createComponent(OrderDetail);
    return { fixture, page: fixture.componentInstance, params, requests, api };
  }
  it('rechaza un identificador inválido sin consultar', () => {
    const { page, api } = setup('abc');
    expect(api.order).not.toHaveBeenCalled();
    expect(page.error()).toContain('identificador');
  });
  it('consulta el nuevo identificador al cambiar la ruta', () => {
    const { params, api } = setup();
    params.next(convertToParamMap({ id: '2' }));
    expect(api.order).toHaveBeenLastCalledWith(2);
  });
  it('ignora respuestas de la ruta anterior', () => {
    const { page, params, requests } = setup();
    params.next(convertToParamMap({ id: '2' }));
    requests[1].next({ ...order, idOrden: 2 });
    requests[0].next(order);
    expect(page.order()?.idOrden).toBe(2);
  });
  it('limpia datos antes de recargar y ante un error', () => {
    const { page, requests } = setup();
    requests[0].next(order);
    page.load();
    expect(page.order()).toBeNull();
    requests[1].error(new HttpErrorResponse({ status: 403 }));
    expect(page.order()).toBeNull();
    expect(page.loading()).toBe(false);
    expect(page.error()).toContain('permiso');
  });
  it('permite reintentar tras error', () => {
    const { page, requests } = setup();
    requests[0].error(new HttpErrorResponse({ status: 500 }));
    page.load();
    requests[1].next(order);
    expect(page.order()).toEqual(order);
    expect(page.error()).toBe('');
  });
  it('cancela la consulta al destruir la pantalla', () => {
    const { fixture, requests } = setup();
    expect(requests[0].observed).toBe(true);
    fixture.destroy();
    expect(requests[0].observed).toBe(false);
  });
});

describe('CU-007: confirmar salida', () => {
  function setup(role: Role = 'OPERARIO_DE_DESPACHO', enabled = true) {
    const params = new BehaviorSubject(convertToParamMap({ id: '1' }));
    const reads: Subject<Order>[] = [];
    const result = new Subject<import('./operaciones.models').Waybill>();
    const api = {
      order: vi.fn(() => {
        const r = new Subject<Order>();
        reads.push(r);
        return r;
      }),
      dispatch: vi.fn(() => result),
      waybill: vi.fn(() => of(guide)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { session: signal({ rol: role }) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { base: '/despacho/ordenes', notice: '', canDispatch: enabled } },
            paramMap: params,
          },
        },
        {provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api},
      ],
    });
    const fixture = TestBed.createComponent(OrderDetail);
    const page = fixture.componentInstance;
    reads[0].next({ ...order, estado: 'Camión Asignado' });
    return { fixture, page, api, reads, result, params };
  }
  const guide = {
    idGrr: 1,
    idOrden: 1,
    numeroOrden: 'PRUEBA',
    numeroGrr: 'GRR-PRUEBA',
    codigoUnicoVerificacion: 'codigo-prueba',
    fechaEmision: '2026-11-01',
    horaEmision: '11:31:31.9425165',
    idCamion: 1,
    placaCamion: 'PRU-001',
    nombreConductor: 'Conductor PRUEBA',
    dniConductor: '00000000',
    puntoPartida: 'Almacén',
    puntoLlegada: 'Cliente PRUEBA',
    montoTotal: 0,
    estado: 'Emitida',
    rutaPdf: 'target/guias_remision/prueba.pdf',
  };
  it('exige revisión explícita antes de enviar', () => {
    const { page, api } = setup();
    page.dispatch();
    expect(api.dispatch).not.toHaveBeenCalled();
    page.reviewDispatch();
    page.dispatch();
    expect(api.dispatch).toHaveBeenCalledWith(1);
  });
  it('cancelar revisión no envía nada', () => {
    const { page, api } = setup();
    page.reviewDispatch();
    page.reviewing.set(false);
    page.dispatch();
    expect(api.dispatch).not.toHaveBeenCalled();
  });
  it('bloquea doble envío y consulta manual durante envío', () => {
    const { page, api } = setup();
    page.reviewDispatch();
    page.dispatch();
    page.dispatch();
    page.load();
    expect(api.dispatch).toHaveBeenCalledTimes(1);
    expect(api.order).toHaveBeenCalledTimes(1);
    expect(page.busy()).toBe(true);
  });
  it.each<Role>(['CHOFER_DE_REPARTO', 'ENCARGADO_DE_ALMACEN', 'REPRESENTANTE_DE_VENTAS'])(
    'no ofrece salida al rol %s',
    (role) => {
      const { page, api } = setup(role);
      page.reviewDispatch();
      page.dispatch();
      expect(page.canDispatch()).toBe(false);
      expect(api.dispatch).not.toHaveBeenCalled();
    },
  );
  it('no ofrece salida en rutas ajenas a despacho aunque sea administrador', () => {
    const { page, api } = setup('ADMINISTRADOR', false);
    page.reviewDispatch();
    page.dispatch();
    expect(api.dispatch).not.toHaveBeenCalled();
  });
  it('rechaza estados no asignados', () => {
    const { page, reads, api } = setup();
    reads[0].next({ ...order, estado: 'Despachado' });
    page.reviewDispatch();
    page.dispatch();
    expect(api.dispatch).not.toHaveBeenCalled();
  });
  it('conserva guía y consulta el nuevo estado sin fabricar stock o estado local', async () => {
    const { page, api, result, reads, fixture } = setup();
    page.reviewDispatch();
    page.dispatch();
    result.next(guide);
    result.complete();
    expect(api.order).toHaveBeenCalledTimes(2);
    expect(page.order()).toBeNull();
    expect(page.waybill()).toEqual(guide);
    reads[1].next({ ...order, estado: 'Despachado' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('GRR-PRUEBA');
    expect(fixture.nativeElement.querySelector('#departure-title')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('11:31:31');
    expect(fixture.nativeElement.textContent).not.toContain('9425165');
    expect(fixture.nativeElement.querySelector('a[href*="target/"]')).toBeNull();
    expect(page.canDispatch()).toBe(false);
    expect(page.busy()).toBe(false);
  });
  it('exige consultar tras error de red, sin repetir automáticamente POST', () => {
    const { page, result, api, reads } = setup();
    page.reviewDispatch();
    page.dispatch();
    result.error(new HttpErrorResponse({ status: 0 }));
    expect(page.busy()).toBe(false);
    expect(page.dispatchError()).toContain('Consulta el estado');
    page.reviewDispatch();
    page.dispatch();
    expect(api.dispatch).toHaveBeenCalledTimes(1);
    page.load();
    reads[1].next({ ...order, estado: 'Despachado' });
    expect(page.canDispatch()).toBe(false);
  });
  it('un error de lectura no habilita otra salida', () => {
    const { page, result, reads } = setup();
    page.reviewDispatch();
    page.dispatch();
    result.error(new HttpErrorResponse({ status: 500 }));
    page.load();
    reads[1].error(new HttpErrorResponse({ status: 500 }));
    expect(page.canDispatch()).toBe(false);
  });
  it('ignora una guía tardía cuando se navega a otro pedido', () => {
    const { page, result, params, reads } = setup();
    page.reviewDispatch();
    page.dispatch();
    params.next(convertToParamMap({ id: '2' }));
    reads[1].next({ ...order, idOrden: 2 });
    result.next(guide);
    result.complete();
    expect(page.waybill()).toBeNull();
    expect(page.order()?.idOrden).toBe(2);
  });
});

describe('GRR: consulta y descarga autenticada', () => {
  const guide = {
    idGrr: 7,
    idOrden: 1,
    numeroOrden: 'PRUEBA',
    numeroGrr: 'GRR-PRUEBA',
    codigoUnicoVerificacion: 'prueba',
    fechaEmision: '2026-11-01',
    horaEmision: '11:00:00',
    idCamion: 1,
    placaCamion: 'PRU-001',
    nombreConductor: 'PRUEBA',
    dniConductor: '',
    puntoPartida: 'Almacén',
    puntoLlegada: 'Destino',
    montoTotal: 0,
    estado: 'Emitida',
    rutaPdf: 'target/no-enlazar.pdf',
  };
  function setup(role: Role = 'OPERARIO_DE_DESPACHO', state = 'Despachado') {
    const params = new BehaviorSubject(convertToParamMap({ id: '1' }));
    const reads: Subject<Order>[] = [];
    const guides: Subject<typeof guide>[] = [];
    const pdfs: Subject<Blob>[] = [];
    const api = {
      order: vi.fn(() => {
        const r = new Subject<Order>();
        reads.push(r);
        return r;
      }),
      waybill: vi.fn(() => {
        const r = new Subject<typeof guide>();
        guides.push(r);
        return r;
      }),
      waybillPdf: vi.fn(() => {
        const r = new Subject<Blob>();
        pdfs.push(r);
        return r;
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { session: signal({ rol: role }) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: { base: '/despacho/ordenes', notice: '', canDispatch: false } },
            paramMap: params,
          },
        },
        {provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api},
      ],
    });
    const fixture = TestBed.createComponent(OrderDetail);
    reads[0].next({ ...order, estado: state });
    return { fixture, page: fixture.componentInstance, api, reads, guides, pdfs, params };
  }
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  it.each<Role>([
    'ADMINISTRADOR',
    'ENCARGADO_DE_ALMACEN',
    'OPERARIO_DE_DESPACHO',
    'CHOFER_DE_REPARTO',
  ])('recupera metadatos al abrir pedido despachado como %s', (role) => {
    const { api, guides, page } = setup(role);
    expect(api.waybill).toHaveBeenCalledWith(1);
    guides[0].next(guide);
    guides[0].complete();
    expect(page.waybill()).toEqual(guide);
    expect(api.waybillPdf).not.toHaveBeenCalled();
  });
  it.each(['Borrador', 'Confirmado', 'Camión Asignado'])(
    'no consulta guía del estado %s',
    (state) => {
      const { api } = setup('ADMINISTRADOR', state);
      expect(api.waybill).not.toHaveBeenCalled();
    },
  );
  it.each<Role>(['REPRESENTANTE_DE_VENTAS', 'OPERARIO_DE_PICKING', 'OPERARIO_DE_CONSOLIDACION'])(
    'no consulta guía con rol %s',
    (role) => {
      const { api, page } = setup(role);
      page.loadWaybill();
      page.downloadWaybill();
      expect(api.waybill).not.toHaveBeenCalled();
      expect(api.waybillPdf).not.toHaveBeenCalled();
    },
  );
  it('presenta ausencia 404 y permite consultar nuevamente sin repetir despacho', () => {
    const { guides, page, api } = setup();
    guides[0].error(new HttpErrorResponse({ status: 404 }));
    expect(page.waybillLoading()).toBe(false);
    expect(page.waybillError()).toContain('No hay una guía');
    page.loadWaybill();
    expect(api.waybill).toHaveBeenCalledTimes(2);
    guides[1].next(guide);
    guides[1].complete();
    expect(page.waybillError()).toBe('');
  });
  it('cancela metadatos al navegar a otro pedido', () => {
    const { guides, page, params } = setup();
    params.next(convertToParamMap({ id: '2' }));
    expect(guides[0].observed).toBe(false);
    guides[0].next(guide);
    expect(page.waybill()).toBeNull();
  });
  it('cancela descarga pendiente al navegar y no crea URL', () => {
    const createObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL: vi.fn() }),
    );
    const { guides, page, params, pdfs } = setup();
    guides[0].next(guide);
    guides[0].complete();
    page.downloadWaybill();
    params.next(convertToParamMap({ id: '2' }));
    expect(pdfs[0].observed).toBe(false);
    pdfs[0].next(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(createObjectURL).not.toHaveBeenCalled();
  });
  it('descarga sólo bajo acción, evita duplicados, usa blob y revoca su URL', () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn(() => 'blob:prueba');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { guides, page, pdfs, api } = setup();
    guides[0].next(guide);
    guides[0].complete();
    expect(api.waybillPdf).not.toHaveBeenCalled();
    page.downloadWaybill();
    page.downloadWaybill();
    expect(api.waybillPdf).toHaveBeenCalledTimes(1);
    const pdf = new Blob(['%PDF'], { type: 'application/pdf' });
    pdfs[0].next(pdf);
    pdfs[0].complete();
    expect(createObjectURL).toHaveBeenCalledWith(pdf);
    expect(click).toHaveBeenCalledTimes(1);
    const link = click.mock.instances[0] as HTMLAnchorElement;
    expect(link.href).toBe('blob:prueba');
    expect(link.download).toBe('guia-7.pdf');
    expect(page.pdfMessage()).toContain('Descarga iniciada');
    expect(page.pdfLoading()).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:prueba');
  });
  it('rechaza contenido no PDF sin iniciar descarga', () => {
    const createObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL: vi.fn() }),
    );
    const { guides, page, pdfs } = setup();
    guides[0].next(guide);
    guides[0].complete();
    page.downloadWaybill();
    pdfs[0].next(new Blob(['error'], { type: 'text/html' }));
    pdfs[0].complete();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(page.pdfError()).toContain('PDF válido');
  });
  it('permite reintentar descarga tras 403 sin perder metadatos', () => {
    const { guides, page, pdfs, api } = setup();
    guides[0].next(guide);
    guides[0].complete();
    page.downloadWaybill();
    pdfs[0].error(new HttpErrorResponse({ status: 403 }));
    expect(page.pdfError()).toContain('permiso');
    expect(page.waybill()).toEqual(guide);
    page.downloadWaybill();
    expect(api.waybillPdf).toHaveBeenCalledTimes(2);
  });
  it('cancela descarga al destruir pantalla', () => {
    const { guides, page, pdfs, fixture } = setup();
    guides[0].next(guide);
    guides[0].complete();
    page.downloadWaybill();
    fixture.destroy();
    expect(pdfs[0].observed).toBe(false);
  });
  it('prepara una vista local sin descarga automática y libera la URL al cambiar pedido',()=>{
    const createObjectURL=vi.fn(()=> 'blob:vista-prueba'),revokeObjectURL=vi.fn();
    vi.stubGlobal('URL',Object.assign(class extends URL {},{createObjectURL,revokeObjectURL}));
    const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
    const {guides,page,pdfs,params}=setup();guides[0].next(guide);guides[0].complete();
    page.downloadWaybill('preview');pdfs[0].next(new Blob(['%PDF'],{type:'application/pdf'}));pdfs[0].complete();
    expect(page.previewUrl()).toBe('blob:vista-prueba');expect(click).not.toHaveBeenCalled();
    params.next(convertToParamMap({id:'2'}));expect(page.previewUrl()).toBeNull();expect(revokeObjectURL).toHaveBeenCalledWith('blob:vista-prueba');
  });
});


