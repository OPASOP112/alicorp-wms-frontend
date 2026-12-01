import {downloadCsv} from '../../shared/exports/export-csv';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { AuditEvent, AuditoriaApi } from './auditoria-api';
// CU-010 / RF-40,41. Filtros y páginas locales; API no admite parámetros.
@Component({ selector: 'app-auditoria', imports: [ReactiveFormsModule], templateUrl: './auditoria.html', styleUrl: './auditoria.scss' })
export class Auditoria {
  exportCsv(): void {
    if (this.busy() || this.loadError() || !this.filtered().length) return;
    downloadCsv('alicorp-auditoria.csv', ['ID','Fecha','Usuario ID','Acción','Entidad','Registro ID','Estado anterior','Estado nuevo','Observaciones'],
      this.filtered().map(row => [row.idLog,row.fechaHora,row.idUsuario,row.accion,row.entidadAfectada,row.idEntidad,row.estadoAnterior,row.estadoNuevo,row.observaciones]));
  }
  private readonly api = inject(AuditoriaApi); private readonly destroyRef = inject(DestroyRef);
  readonly busy = signal(false); readonly error = signal(''); readonly loadError = signal('');
  readonly rows = signal<AuditEvent[]>([]); readonly selected = signal<AuditEvent | null>(null);
  readonly page = signal(0); readonly pageSize = 20;
  readonly form = inject(NonNullableFormBuilder).group({ search: '', desde: '', hasta: '' });
  readonly filters = signal({ search: '', desde: '', hasta: '' });
  readonly filtered = computed(() => {
    const { search, desde, hasta } = this.filters(); const query = search.trim().toLocaleLowerCase('es');
    return this.rows().filter(row => {
      const date = row.fechaHora?.slice(0, 10) ?? '';
      return (!desde || date >= desde) && (!hasta || (!!date && date <= hasta)) &&
        (!query || [row.accion, row.entidadAfectada, row.idUsuario, row.idEntidad].some(value => String(value ?? '').toLocaleLowerCase('es').includes(query)));
    });
  });
  readonly pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  readonly visible = computed(() => this.filtered().slice(this.page() * this.pageSize, (this.page() + 1) * this.pageSize));
  constructor() { this.load(); }
  apply(): void {
    const filters = this.form.getRawValue();
    if (filters.desde && filters.hasta && filters.desde > filters.hasta) { this.error.set('La fecha inicial no puede ser posterior a la fecha final.'); return; }
    this.error.set(''); this.filters.set(filters); this.page.set(0); this.selected.set(null);
  }
  reset(): void { this.form.reset(); this.apply(); }
  load(): void {
    if (this.busy()) return;
    this.busy.set(true); this.loadError.set(''); this.selected.set(null); this.rows.set([]); this.page.set(0);
    this.api.listar().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: rows => this.rows.set(rows), error: (error: unknown) => this.loadError.set(errorMessage(error)),
    });
  }
  move(delta: number): void { this.page.update(page => Math.max(0, Math.min(this.pages() - 1, page + delta))); this.selected.set(null); }
}



