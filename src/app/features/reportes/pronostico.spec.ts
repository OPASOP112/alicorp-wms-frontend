import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Pronostico } from './pronostico';
import { PronosticoApi } from './pronostico-api';
import { CatalogApi } from '../catalogos/catalog-api';

describe('Pronostico: consultas explícitas', () => {
  function setup() {
    const response = new Subject<never[]>();
    const api = { consultar: vi.fn(() => response) };
    const catalog = {
      list: vi.fn(() =>
        of([
          { idProducto: 1, nombre: 'Activo', codigoGtin: 'G1', estado: true },
          { idProducto: 2, nombre: 'Inactivo', codigoGtin: 'G2', estado: false },
        ]),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PronosticoApi, useValue: api },
        { provide: CatalogApi, useValue: catalog },
      ],
    });
    return { page: TestBed.createComponent(Pronostico).componentInstance, api, catalog, response };
  }

  it('no genera pronósticos al abrir', () => {
    const { api } = setup();
    expect(api.consultar).not.toHaveBeenCalled();
  });

  it('ofrece únicamente productos activos', () => {
    const { page } = setup();
    expect(page.products().map((p) => p.idProducto)).toEqual([1]);
  });

  it('rechaza un horizonte fuera del rango 1-12', () => {
    const { page, api } = setup();
    page.form.controls.horizonte.setValue(0);
    page.consultar();
    page.form.controls.horizonte.setValue(13);
    page.consultar();
    expect(api.consultar).not.toHaveBeenCalled();
  });

  it('envía el modelo seleccionado (Holt-Winters o Random Forest)', () => {
    const { page, api } = setup();
    page.form.controls.modelo.setValue('RANDOM_FOREST');
    page.consultar();
    expect(api.consultar).toHaveBeenCalledWith(null, 4, 'RANDOM_FOREST');
  });

  it('evita consultas duplicadas mientras responde', () => {
    const { page, api } = setup();
    page.consultar();
    page.consultar();
    expect(api.consultar).toHaveBeenCalledTimes(1);
  });

  it('libera controles al fallar sin afirmar consulta exitosa', () => {
    const { page, response } = setup();
    page.consultar();
    response.error(new HttpErrorResponse({ status: 500 }));
    expect(page.busy()).toBe(false);
    expect(page.consulted()).toBe(false);
    expect(page.error()).not.toBe('');
  });

  it('permite recargar productos tras fallo', () => {
    const { page, catalog } = setup();
    catalog.list.mockImplementationOnce(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    page.loadProducts();
    expect(page.productsError()).not.toBe('');
    page.loadProducts();
    expect(page.productsError()).toBe('');
    expect(page.products()).toHaveLength(1);
  });

  it('construye la geometría del gráfico histórico + proyección', () => {
    const { page } = setup();
    const model = page.chart({
      idProducto: 1,
      historico: [
        { etiqueta: '2026-S40', fechaInicio: '2026-09-28', valor: 10, proyectado: false },
        { etiqueta: '2026-S41', fechaInicio: '2026-10-05', valor: 20, proyectado: false },
      ],
      proyeccion: [
        { etiqueta: '2026-S42', fechaInicio: '2026-10-12', valor: 30, proyectado: true },
        { etiqueta: '2026-S43', fechaInicio: '2026-10-19', valor: 40, proyectado: true },
      ],
    } as never);
    expect(model.puntos).toHaveLength(4);
    expect(model.puntos.filter((p) => p.proyectado)).toHaveLength(2);
    expect(model.historico).not.toBe('');
    expect(model.proyeccion).not.toBe('');
  });
});