import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderCreate } from './order-create';
import {PedidosApi} from './pedidos-api';
import {CatalogosConsultaApi} from '../compartido/catalogos-consulta-api';
import {AsignacionPickingApi} from '../asignar-picking/asignacion-picking-api';
import {PickingApi} from '../ejecutar-picking/picking-api';
import {ConsolidacionApi} from '../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../despachar-pedido/despacho-api';
const customer = { idCliente: 7, razonSocial: 'Cliente de prueba', estado: true };
const product = {
  idProducto: 3,
  nombre: 'Producto de prueba',
  precio: 5,
  stockDisponible: 10,
  estado: true,
};
describe('CU-002 registro de pedidos', () => {
  function setup(fails = false) {
    const response = new Subject<unknown>();
    const api = {
      customers: vi.fn(() =>
        fails ? throwError(() => new HttpErrorResponse({ status: 0 })) : of([customer]),
      ),
      products: vi.fn(() => of([product])),
      createOrder: vi.fn((_request: unknown, _draft: boolean) => response),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), {provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api}],
    });
    const fixture = TestBed.createComponent(OrderCreate);
    return { fixture, page: fixture.componentInstance, api, response };
  }
  it('permite reintentar y no muestra el formulario cuando fallan los catálogos', async () => {
    const { fixture, page, api } = setup(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Reintentar carga');
    api.customers.mockImplementation(() => of([customer]));
    page.loadCatalogs();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('form')).toBeTruthy();
    expect(page.ready()).toBe(true);
  });
  it('acumula productos sin superar el stock informado', () => {
    const { page } = setup();
    page.add(3, 6);
    page.add(3, 5);
    expect(page.lines()[0].quantity).toBe(6);
    expect(page.total()).toBe(30);
    expect(page.error()).toContain('stock');
  });
  it('rechaza cantidades fraccionarias o negativas', () => {
    const { page } = setup();
    page.add(3, 1.5);
    page.add(3, -1);
    expect(page.lines()).toEqual([]);
  });
  it('usa el semáforo informado por la API (RNF-24) y prioriza la cantidad sobre el stock', () => {
    const { page } = setup();
    const line = (stockDisponible: number, estadoStock: string, quantity: number) => ({
      product: { ...product, codigoGtin: 'GTIN', stockDisponible, estadoStock },
      quantity,
    });
    expect(page.getStockStatus(line(10, 'SIN_STOCK', 1))).toBe('Rojo');
    expect(page.getStockStatus(line(10, 'BAJO_STOCK', 1))).toBe('Amarillo');
    expect(page.getStockStatus(line(10, 'DISPONIBLE', 10))).toBe('Verde');
    expect(page.getStockStatus(line(3, 'DISPONIBLE', 5))).toBe('Rojo');
  });
  it('no revisa ni envía un cliente fuera del catálogo recibido', () => {
    const { page, api } = setup();
    page.form.controls.idCliente.setValue(999);
    page.add(3, 1);
    page.review();
    page.save(false);
    expect(page.reviewing()).toBe(false);
    expect(api.createOrder).not.toHaveBeenCalled();
  });
  it('invalida la revisión cuando cambian las líneas', () => {
    const { page } = setup();
    page.form.controls.idCliente.setValue(7);
    page.add(3, 1);
    page.review();
    expect(page.reviewing()).toBe(true);
    page.add(3, 1);
    expect(page.reviewing()).toBe(false);
  });
  it('envía una sola solicitud y conserva el pedido si el servidor falla', () => {
    const { page, api, response } = setup();
    page.form.controls.idCliente.setValue(7);
    page.add(3, 2);
    page.review();
    page.save(false);
    page.save(false);
    expect(api.createOrder).toHaveBeenCalledTimes(1);
    expect(api.createOrder.mock.calls[0][0]).toEqual({
      idCliente: 7,
      prioridad: '',
      observaciones: '',
      detalles: [{ idProducto: 3, cantidad: 2 }],
    });
    response.error(new HttpErrorResponse({ status: 409 }));
    expect(page.busy()).toBe(false);
    expect(page.lines()).toHaveLength(1);
    expect(page.error()).toContain('conflicto');
  });
  it('impide revisar y enviar textos que exceden los límites del servidor', () => {
    const { page, api } = setup();
    page.form.controls.idCliente.setValue(7);
    page.add(3, 1);
    page.form.controls.prioridad.setValue('x'.repeat(11));
    page.review(); page.save(false);
    expect(page.error()).toContain('10 caracteres');
    expect(api.createOrder).not.toHaveBeenCalled();
    page.form.controls.prioridad.setValue('Normal');
    page.form.controls.observaciones.setValue('x'.repeat(256));
    page.review(); page.save(true);
    expect(api.createOrder).not.toHaveBeenCalled();
    page.form.controls.observaciones.setValue('x'.repeat(255));
    page.review();
    expect(page.reviewing()).toBe(true);
  });
  it('avisa antes de abandonar una página con un pedido sin guardar', () => {
    const { fixture, page } = setup();
    fixture.detectChanges();
    const clean = new Event('beforeunload', {cancelable:true});
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    page.add(3, 1);
    const dirty = new Event('beforeunload', {cancelable:true});
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
    page.remove(3);
    const cleared = new Event('beforeunload', {cancelable:true});
    window.dispatchEvent(cleared);
    expect(cleared.defaultPrevented).toBe(false);
    fixture.destroy();
    const destroyed = new Event('beforeunload', {cancelable:true});
    window.dispatchEvent(destroyed);
    expect(destroyed.defaultPrevented).toBe(false);
  });});



