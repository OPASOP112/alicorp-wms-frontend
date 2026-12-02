import { downloadCsv } from '../../shared/exports/export-csv';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { CatalogApi } from '../catalogos/catalog-api';
import { Producto } from '../catalogos/catalog.models';
import { ModeloPronostico, PronosticoApi } from './pronostico-api';
import { PronosticoDemandaResponseDTO, PronosticoProductoDTO, PuntoSerieDTO } from './api.models';

export interface ChartPunto {
  x: number;
  y: number;
  proyectado: boolean;
  etiqueta: string;
  valor: number;
}

export interface ChartModel {
  historico: string;
  proyeccion: string;
  maxValor: number;
  limiteX: number;
  puntos: ChartPunto[];
  etiquetas: { x: number; text: string }[];
}

@Component({
  selector: 'app-pronostico',
  imports: [ReactiveFormsModule],
  templateUrl: './pronostico.html',
  styleUrl: './pronostico.scss',
})
export class Pronostico {
  private readonly api = inject(PronosticoApi);
  private readonly catalog = inject(CatalogApi);
  private readonly destroyRef = inject(DestroyRef);

  private static readonly CHART_W = 720;
  private static readonly CHART_H = 220;
  private static readonly PAD = { l: 48, r: 18, t: 18, b: 32 };
  private static readonly HORIZONTE_POR_DEFECTO = 4;
  private static readonly Z_95 = 1.96;

  readonly products = signal<Producto[]>([]);
  readonly productsError = signal('');
  readonly loadingProducts = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly consulted = signal(false);
  readonly data = signal<PronosticoDemandaResponseDTO | null>(null);

  readonly form = new FormGroup({
    idProducto: new FormControl<number | null>(null),
    horizonte: new FormControl<number>(Pronostico.HORIZONTE_POR_DEFECTO, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(12)],
    }),
    modelo: new FormControl<ModeloPronostico>('HOLT_WINTERS', {
      nonNullable: true,
    }),
  });

  constructor() {
    this.loadProducts();
  }

  loadProducts(): void {
    if (this.loadingProducts()) return;
    this.loadingProducts.set(true);
    this.productsError.set('');
    this.catalog
      .list('productos')
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loadingProducts.set(false)),
      )
      .subscribe({
        next: (items) => this.products.set(items.filter((p) => p.estado)),
        error: () =>
          this.productsError.set('No se pudo cargar la lista de productos. Pulsa Reintentar productos.'),
      });
  }

  aplicarHorizonte(semanas: number): void {
    if (this.busy()) return;
    this.form.controls.horizonte.setValue(semanas);
    this.consultar();
  }

  consultar(): void {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    const { idProducto, horizonte, modelo } = this.form.getRawValue();
    if (this.form.invalid || horizonte < 1 || horizonte > 12) {
      this.error.set('El horizonte debe ser un número entero entre 1 y 12 semanas.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.data.set(null);
    this.consulted.set(false);
    this.api
      .consultar(idProducto, horizonte, modelo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (response) => {
          this.data.set(response);
          this.consulted.set(true);
        },
        error: (error: unknown) => this.error.set(errorMessage(error)),
      });
  }

  modeloLabel(modelo: string | undefined | null): string {
    return modelo === 'RANDOM_FOREST'
      ? 'Random Forest (Machine Learning · Smile)'
      : 'Holt-Winters amortiguado (Series de tiempo)';
  }

  chart(producto: PronosticoProductoDTO): ChartModel {
    const serie: PuntoSerieDTO[] = [...(producto.historico ?? []), ...(producto.proyeccion ?? [])];
    const n = serie.length;
    const vacio: ChartModel = { historico: '', proyeccion: '', maxValor: 1, limiteX: 0, puntos: [], etiquetas: [] };
    if (n === 0) return vacio;

    const PAD = Pronostico.PAD;
    const innerW = Pronostico.CHART_W - PAD.l - PAD.r;
    const innerH = Pronostico.CHART_H - PAD.t - PAD.b;
    const maxValor = Math.max(1, ...serie.map((p) => Number(p.valor ?? 0)));
    const stepX = n > 1 ? innerW / (n - 1) : 0;
    const x = (i: number) => PAD.l + i * stepX;
    const y = (v: number) => PAD.t + (1 - v / maxValor) * innerH;

    const puntos: ChartPunto[] = serie.map((p, i) => ({
      x: x(i),
      y: y(Number(p.valor ?? 0)),
      proyectado: !!p.proyectado,
      etiqueta: p.etiqueta,
      valor: Number(p.valor ?? 0),
    }));

    const historicoPts = puntos.slice(0, producto.historico?.length ?? 0);
    const inicioProyeccion = Math.max(0, (producto.historico?.length ?? 0) - 1);
    const proyeccionPts = puntos.slice(inicioProyeccion);
    const linea = (lista: ChartPunto[]) => lista.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const etiquetas = puntos
      .filter((_, i) => i === 0 || i === n - 1 || i % 2 === 0)
      .map((p) => ({ x: p.x, text: p.etiqueta }));

    return {
      historico: linea(historicoPts),
      proyeccion: proyeccionPts.length > 1 ? linea(proyeccionPts) : '',
      maxValor: Math.round(maxValor),
      limiteX: historicoPts.length ? historicoPts[historicoPts.length - 1].x : 0,
      puntos,
      etiquetas,
    };
  }

  rangoConfianza(valor: number | null, rmse: number | null): { min: number; max: number } {
    const v = Number(valor ?? 0);
    const margen = Pronostico.Z_95 * Number(rmse ?? 0);
    return {
      min: Math.max(0, Math.round(v - margen)),
      max: Math.round(v + margen),
    };
  }

  tendenciaLabel(tendencia: string | null): string {
    if (tendencia === 'CRECIENTE') return 'Creciente';
    if (tendencia === 'DECRECIENTE') return 'Decreciente';
    return 'Estable';
  }

  tendenciaClass(tendencia: string | null): string {
    if (tendencia === 'CRECIENTE') return 'badge badge-success';
    if (tendencia === 'DECRECIENTE') return 'badge badge-danger';
    return 'badge';
  }

  exportCsv(): void {
    const response = this.data();
    if (this.busy() || !response || !response.productos.length) return;

    const algoritmo = this.modeloLabel(response.modelo);
    const productosOrdenados = [...response.productos].sort((a, b) =>
      (a.nombre || '').localeCompare(b.nombre || ''),
    );

    const filas = productosOrdenados.flatMap((producto) => {
      const serieCompleta = [
        ...(producto.historico ?? []).map((p) => ({ ...p, tipo: 'Histórico' })),
        ...(producto.proyeccion ?? []).map((p) => ({ ...p, tipo: 'Proyección' })),
      ].sort((a, b) => (a.fechaInicio || '').localeCompare(b.fechaInicio || ''));

      return serieCompleta.map((punto) => {
        const esProyeccion = punto.tipo === 'Proyección';
        const rango = esProyeccion ? this.rangoConfianza(punto.valor, producto.rmse) : null;
        return [
          algoritmo,
          producto.codigoGtin || '',
          producto.nombre || '',
          producto.categoria || '',
          producto.unidadMedida || '',
          punto.etiqueta || '',
          punto.fechaInicio || '',
          punto.tipo,
          punto.valor ?? 0,
          rango ? rango.min : '',
          rango ? rango.max : '',
          this.tendenciaLabel(producto.tendencia),
          producto.demandaPromedio ?? 0,
          producto.mae ?? 0,
          producto.rmse ?? 0,
          producto.r2 ?? 0,
        ];
      });
    });

    downloadCsv(
      'alicorp-pronostico-demanda.csv',
      [
        'Modelo',
        'GTIN',
        'Producto',
        'Categoría',
        'Unidad',
        'Periodo',
        'Inicio de semana',
        'Tipo',
        'Demanda',
        'Mínimo (95%)',
        'Máximo (95%)',
        'Tendencia',
        'Promedio semanal',
        'MAE',
        'RMSE',
        'R2',
      ],
      filas,
    );
  }
}