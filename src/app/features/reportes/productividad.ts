import {downloadCsv} from '../../shared/exports/export-csv';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { CatalogApi } from '../catalogos/catalog-api';
import { Usuario } from '../catalogos/catalog.models';
import { normalizeRole } from '../../core/auth/auth-service';
import { ProductividadReporte, ReportesApi } from './reportes-api';
// CU-009 / RF-32: sólo valores reportados por el servicio.
@Component({
  selector: 'app-productividad',
  imports: [ReactiveFormsModule],
  templateUrl: './productividad.html',
  styleUrl: './productividad.scss',
})
export class Productividad {
  exportCsv(): void {
    if (this.busy() || !this.consulted() || !this.rows().length) return;
    downloadCsv('alicorp-productividad.csv', ['Operario ID','Operario','Inicio','Fin','Pedidos completados','Minutos promedio','Incidencias','Unidades recolectadas'],
      this.rows().map(row => [row.idOperario,row.nombreOperario,row.fechaInicio,row.fechaFin,row.pedidosCompletados,row.tiempoPromedioPorPedido,row.incidenciasRegistradas,row.productosRecolectados]));
  }
  private readonly api = inject(ReportesApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly operators = signal<Usuario[]>([]);
  readonly operatorError = signal('');
  private readonly catalog = inject(CatalogApi);
  readonly loadingOperators = signal(false);
  constructor() { this.loadOperators(); }
  loadOperators() {
    if(this.loadingOperators()) return;
    this.loadingOperators.set(true); this.operatorError.set(''); this.operators.set([]);
    this.catalog
      .list('usuarios')
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loadingOperators.set(false)))
      .subscribe({
        next: (users) =>
          this.operators.set(
            users.filter((u) => u.estado && normalizeRole(u.rol) === 'OPERARIO_DE_PICKING'),
          ),
        error: () =>
          this.operatorError.set(
            'No se pudo cargar la lista de operarios. Pulsa Reintentar operarios.',
          ),
      });
  }
  readonly busy = signal(false);
  readonly error = signal('');
  readonly consulted = signal(false);
  readonly rows = signal<ProductividadReporte[]>([]);
  readonly form = new FormGroup({
    idOperario: new FormControl<number | null>(null, [
      Validators.min(1),
      Validators.pattern(/^\d+$/),
    ]),
    fechaInicio: new FormControl('', { nonNullable: true }),
    fechaFin: new FormControl('', { nonNullable: true }),
  });
  consultar(): void {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    const filtros = this.form.getRawValue();
    if (filtros.idOperario !== null && !this.operators().some(operator => operator.idUsuario === filtros.idOperario)) { this.error.set('Selecciona un operario activo de la lista.'); return; }
    if (this.form.invalid) {
      this.error.set('El identificador del operario debe ser un entero positivo.');
      return;
    }
    if (filtros.fechaInicio && filtros.fechaFin && filtros.fechaInicio > filtros.fechaFin) {
      this.error.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.rows.set([]);
    this.consulted.set(false);
    this.api
      .consultar(filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.consulted.set(true);
        },
        error: (error: unknown) => this.error.set(errorMessage(error)),
      });
  }
}



