import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { PickingTasks } from './picking-tasks';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import {CatalogosConsultaApi} from '../compartido/catalogos-consulta-api';
import {AsignacionPickingApi} from '../asignar-picking/asignacion-picking-api';
import {PickingApi} from './picking-api';
import {ConsolidacionApi} from '../consolidar-pedido/consolidacion-api';
import {AsignacionCamionApi} from '../asignar-camion/asignacion-camion-api';
import {DespachoApi} from '../despachar-pedido/despacho-api';
import { PickingTask } from '../compartido/operaciones.models';
const task: PickingTask = { idAsignacion:null,fechaInicio:null,fechaFin:null,
  idLista: 1,
  idOrden: 2,
  numeroOrden: 'ORD-2',
  idProducto: 3,
  nombreProducto: 'Producto de prueba',
  codigoGtin: '0123',
  cantidadSolicitada: 4,
  cantidadRecolectada: 0,
  ubicacionPasillo: 'A',
  ubicacionEstante: '1',
  ubicacionNivel: '2',
  estado: 'Pendiente',
};
describe('Confirmación de picking', () => {
  it('bloquea doble envío mientras la confirmación está pendiente', () => {
    const response = new Subject<PickingTask>();
    const api = { tasks: () => of([task]), finishTask: vi.fn(() => response) };
    TestBed.configureTestingModule({ providers: [{provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api}] });
    const fixture = TestBed.createComponent(PickingTasks);
    const page = fixture.componentInstance;
    page.select({...task, cantidadRecolectada:4}, 'finish');
    page.finish();
    page.finish();
    expect(api.finishTask).toHaveBeenCalledTimes(1);
    expect(page.busy()).toBe(true);
    response.next({ ...task, estado: 'Recolectado' });
    response.complete();
    expect(page.busy()).toBe(false);
    expect(page.selected()).toBeNull();
  });
  it('no registra incidencias vacías', () => {
    const api = { tasks: () => of([task]), incidence: vi.fn() };
    TestBed.configureTestingModule({ providers: [{provide: PedidosApi, useValue: api}, {provide: CatalogosConsultaApi, useValue: api}, {provide: AsignacionPickingApi, useValue: api}, {provide: PickingApi, useValue: api}, {provide: ConsolidacionApi, useValue: api}, {provide: AsignacionCamionApi, useValue: api}, {provide: DespachoApi, useValue: api}] });
    const page = TestBed.createComponent(PickingTasks).componentInstance;
    page.select(task, 'incidence');
    page.incidence();
    expect(api.incidence).not.toHaveBeenCalled();
    expect(page.error()).toContain('tipo');
  });
});


