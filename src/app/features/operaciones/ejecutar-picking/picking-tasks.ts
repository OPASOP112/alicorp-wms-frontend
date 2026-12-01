import {HttpErrorResponse} from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {PickingApi} from './picking-api';
import { PickingTask } from '../compartido/operaciones.models';
import { errorMessage } from '../../../core/http/api-error';
@Component({
  selector: 'app-picking-tasks',
  imports: [ReactiveFormsModule],
  styleUrl: '../compartido/operaciones.scss',
  templateUrl: './picking-tasks.html',
})
export class PickingTasks {
  private readonly pickingApi = inject(PickingApi);
  private readonly destroy = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly tasks = signal<PickingTask[]>([]);
  readonly selected = signal<PickingTask | null>(null);
  readonly scanNeedsRefresh = signal(false);
  readonly mode = signal<'finish' | 'incidence'>('finish');
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly form = this.fb.group({
    tipoIncidenciaGeneral: ['', Validators.required],
    descripcion: ['', Validators.required],
    observaciones: [''],
  });
  constructor() {
    this.load();
  }
  load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.pickingApi.tasks()
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (rows) => {
          this.tasks.set(rows);
          if (this.selected()) this.selected.set(rows.find(t => t.idLista === this.selected()?.idLista) ?? null);
          this.scanNeedsRefresh.set(false);
        },
        error: (e) => {
          this.tasks.set([]);
          this.error.set(errorMessage(e));
        },
      });
  }
  select(task: PickingTask, mode: 'finish' | 'incidence') {
    this.selected.set(task);
    this.mode.set(mode);
    this.form.reset();
    this.error.set('');
    this.message.set('');
  }
  confirmCollection() {
    const task = this.selected();
    if (!task || this.busy() || this.loading() || this.scanNeedsRefresh() || this.mode() !== 'finish') return;
    const collected = task.cantidadRecolectada ?? 0;
    const pending = task.cantidadSolicitada - collected;
    if (pending <= 0) return;
    this.busy.set(true); this.error.set('');
    this.pickingApi.scan(task.idLista, {
      codigo: task.codigoGtin,
      cantidad: pending,
      cantidadEsperada: collected,
    })
      .pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy.set(false))).subscribe({
        next: updated => {
          this.selected.set(updated);
          this.tasks.update(rows => rows.map(t => t.idLista === updated.idLista ? updated : t));
          this.message.set(`${pending} unidad(es) registradas por el servidor.`);
        },
        error: e => {
          this.scanNeedsRefresh.set(true);
          this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e));
        }
      });
  }
  finish() {
    const task = this.selected();
    if (!task || this.busy() || this.scanNeedsRefresh() || this.mode() !== 'finish') return;
    if (task.cantidadRecolectada !== task.cantidadSolicitada) { this.error.set('Confirma todas las unidades antes de finalizar.'); return; }
    this.busy.set(true);
    this.error.set('');
    this.pickingApi.finishTask(task.idLista)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.selected.set(null);
          this.message.set('Recolección confirmada.');
          this.load();
        },
        error: (e) => this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e)),
      });
  }
  incidence() {
    const task = this.selected();
    if (!task || this.busy()) return;
    const raw = this.form.getRawValue();
    if (!raw.tipoIncidenciaGeneral.trim() || !raw.descripcion.trim()) {
      this.error.set('Indica el tipo y la descripción de la incidencia.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.pickingApi.incidence(task.idLista, raw)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.selected.set(null);
          this.message.set(
            'Incidencia registrada. Su resolución sigue pendiente; no confirma la recolección.',
          );
        },
        error: (e) => this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e)),
      });
  }
}

