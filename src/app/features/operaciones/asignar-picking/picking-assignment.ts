import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import {AsignacionPickingApi} from './asignacion-picking-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import { CatalogApi } from '../../catalogos/catalog-api';
import { Usuario } from '../../catalogos/catalog.models';
import { Order } from '../compartido/operaciones.models';
import { normalizeRole } from '../../../core/auth/auth-service';
import {PickingAssignmentResult} from '../compartido/operaciones.models';
import {HttpErrorResponse} from '@angular/common/http';
import { errorMessage } from '../../../core/http/api-error';
@Component({
  selector: 'app-picking-assignment',
  imports: [ReactiveFormsModule],
  styleUrl: '../compartido/operaciones.scss',
  templateUrl: './picking-assignment.html',
})
export class PickingAssignment {
  private readonly asignacionPickingApi = inject(AsignacionPickingApi);
private readonly pedidosApi = inject(PedidosApi);
  private readonly catalog = inject(CatalogApi);
  private readonly destroy = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    idOrden: [0, Validators.min(1)],
    idOperarioPicking: [0, Validators.min(1)],
  });
  readonly reassigning = signal(false);
  readonly currentAssignment = signal<PickingAssignmentResult | null>(null);
  readonly orders = signal<Order[]>([]);
  readonly users = signal<Usuario[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly reviewing = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  constructor() {
    this.load();
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {this.reviewing.set(false); this.currentAssignment.set(null);});
  }
  load() {
    this.reviewing.set(false);
    this.loading.set(true);
    this.error.set('');
    forkJoin({ orders: this.pedidosApi.orders(), users: this.catalog.list('usuarios') })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (r) => {
          this.orders.set(r.orders.filter((o) => o.estado === (this.reassigning() ? 'Asignado a Picking' : 'Confirmado')));
          this.users.set(
            r.users.filter((u) => u.estado && normalizeRole(u.rol) === 'OPERARIO_DE_PICKING'),
          );
        },
        error: (e) => {
          this.orders.set([]);
          this.users.set([]);
          this.error.set(errorMessage(e));
        },
      });
  }
  changeMode(reassign: boolean) {
    if (this.busy() || this.loading()) return;
    this.reassigning.set(reassign); this.currentAssignment.set(null); this.form.reset(); this.message.set(''); this.load();
  }
  selectedOrder() {
    return this.orders().find((o) => o.idOrden === this.form.controls.idOrden.value)?.numeroOrden;
  }
  selectedUser() {
    return this.users().find((u) => u.idUsuario === this.form.controls.idOperarioPicking.value)
      ?.username;
  }
  review() {
    if (this.form.invalid || !this.selectedOrder() || !this.selectedUser()) {
      this.error.set('Selecciona una orden confirmada y un operario de la lista.');
      return;
    }
    this.error.set('');
    if (this.reassigning()) {
      this.busy.set(true);
      this.asignacionPickingApi.assignment(this.form.controls.idOrden.value)
        .pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy.set(false)))
        .subscribe({next: assignment => {
          if (assignment.idOperarioPicking === this.form.controls.idOperarioPicking.value) { this.error.set('Selecciona un operario diferente.'); return; }
          this.currentAssignment.set(assignment); this.reviewing.set(true);
        }, error: e => this.error.set(errorMessage(e))});
      return;
    }
    this.reviewing.set(true);
  }
  save() {
    if (this.busy() || !this.reviewing() || this.form.invalid) return;
    const data = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    const operation = this.reassigning() ? this.asignacionPickingApi.reassignPicking(data.idOrden, data.idOperarioPicking)
      : this.asignacionPickingApi.assignPicking(data.idOrden, data.idOperarioPicking);
    operation
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.message.set(this.reassigning() ? 'Picking reasignado; tareas e inventario conservados.' : 'Picking asignado correctamente.');
          this.load();
        },
        error: (e) => this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e)),
      });
  }
}

