import {TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, provideRouter, Router} from '@angular/router';
import {HttpErrorResponse, provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {of, Subject} from 'rxjs';
import {OrderCreate} from './order-create';
import {PedidosApi} from './pedidos-api';
import {CatalogosConsultaApi} from '../compartido/catalogos-consulta-api';
import {OrdenResponseDTO} from './api.models';

const draft: OrdenResponseDTO = {
  idOrden: 2, numeroOrden: 'PRUEBA-BORRADOR', idCliente: 7, razonSocialCliente: 'PRUEBA', nombreCliente: null,
  idUsuarioVentas: 9, nombreUsuarioVentas: 'PRUEBA', montoTotal: 10, estado: 'Borrador', prioridad: 'Normal',
  observaciones: 'Anterior', fechaOrden: null, fechaConfirmacion: null, fechaEntregaEstimada: null, fechaEntregaReal: null,
  detalles: [{idDetalle: 1, idProducto: 3, nombreProducto: 'PRUEBA', codigoGtin: '123', cantidadSolicitada: 2, precioUnitario: 5, subtotal: 10}],
};
describe('CU-002 reanudación de borradores', () => {
  function setup(state = 'Borrador') {
    const response = new Subject<OrdenResponseDTO>();
    const api = {order: vi.fn(() => of({...draft, estado: state})), updateDraft: vi.fn(() => response), confirmDraft: vi.fn(() => response), createOrder: vi.fn()};
    TestBed.configureTestingModule({providers: [provideRouter([]),
      {provide: ActivatedRoute, useValue: {snapshot: {paramMap: convertToParamMap({id: '2'})}}},
      {provide: PedidosApi, useValue: api},
      {provide: CatalogosConsultaApi, useValue: {
        customers: () => of([{idCliente: 7, razonSocial: 'PRUEBA', estado: true}]),
        products: () => of([{idProducto: 3, nombre: 'PRUEBA', estado: true, precio: 6, stockDisponible: 10}]),
      }},
    ]});
    const fixture = TestBed.createComponent(OrderCreate);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return {fixture, page: fixture.componentInstance, api, response, navigate};
  }
  it('recupera las líneas y usa precios vigentes sin marcar la carga como edición', () => {
    const {page} = setup();
    expect(page.draftId).toBe(2); expect(page.form.controls.idCliente.value).toBe(7);
    expect(page.lines()[0].quantity).toBe(2); expect(page.total()).toBe(12);
    expect(page.hasUnsavedChanges()).toBe(false);
    page.remove(3); expect(page.hasUnsavedChanges()).toBe(true);
  });
  it('guarda el mismo borrador sin crear otro pedido ni enviar identidad', () => {
    const {page, api, response, navigate} = setup();
    page.form.controls.observaciones.setValue('Actualizada'); page.review(); page.save(true); page.save(true);
    expect(api.updateDraft).toHaveBeenCalledTimes(1);
    expect(api.updateDraft).toHaveBeenCalledWith(2, {idCliente: 7, prioridad: 'Normal', observaciones: 'Actualizada', detalles: [{idProducto: 3, cantidad: 2}]});
    expect(api.createOrder).not.toHaveBeenCalled();
    response.next(draft); expect(navigate).toHaveBeenCalledWith(['/ventas/pedidos', 2]);
  });
  it('confirma cambios en una sola solicitud y conserva el formulario si falta stock', () => {
    const {page, api, response} = setup(); page.review(); page.save(false);
    expect(api.confirmDraft).toHaveBeenCalledTimes(1); expect(api.updateDraft).not.toHaveBeenCalled();
    response.error(new HttpErrorResponse({status: 400, error: {error: 'Stock insuficiente'}}));
    expect(page.lines()).toHaveLength(1); expect(page.busy()).toBe(false); expect(page.error()).toContain('Stock');
  });
  it('bloquea un segundo envío tras resultado de red incierto', () => {
    const {page, api, response} = setup(); page.review(); page.save(false);
    response.error(new HttpErrorResponse({status: 0})); page.save(false);
    expect(page.uncertain()).toBe(true); expect(api.confirmDraft).toHaveBeenCalledTimes(1);
  });
  it('edita cantidades e invalida la revisión previa', () => {
    const {page} = setup(); page.review();
    expect(page.setQuantity(3, 4)).toBe('4');
    expect(page.lines()[0].quantity).toBe(4); expect(page.reviewing()).toBe(false);
    expect(page.hasUnsavedChanges()).toBe(true);
  });
  it('restaura la cantidad anterior ante valores inválidos', () => {
    const {page} = setup();
    expect(page.setQuantity(3, 0)).toBe('2');
    expect(page.setQuantity(3, 1.5)).toBe('2');
    expect(page.lines()[0].quantity).toBe(2);
  });
  it('no permite editar un pedido confirmado', () => {
    const {page, api} = setup('Confirmado'); page.review(); page.save(true);
    expect(page.ready()).toBe(false); expect(api.updateDraft).not.toHaveBeenCalled();
  });
});
describe('Contratos HTTP de borradores', () => {
  it('usa PUT para guardar y POST para confirmar con el DTO existente', () => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    const api = TestBed.inject(PedidosApi), http = TestBed.inject(HttpTestingController);
    const request = {idCliente: 7, detalles: [{idProducto: 3, cantidad: 2}]};
    api.updateDraft(2, request).subscribe();
    const edit = http.expectOne('/api/ordenes/2/borrador'); expect(edit.request.method).toBe('PUT'); expect(edit.request.body).toEqual(request); edit.flush(draft);
    api.confirmDraft(2, request).subscribe();
    const confirm = http.expectOne('/api/ordenes/2/confirmar'); expect(confirm.request.method).toBe('POST'); expect(confirm.request.body).toEqual(request); confirm.flush({...draft, estado: 'Confirmado'});
    http.verify();
  });
});
