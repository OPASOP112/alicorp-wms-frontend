import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import {AsignacionCamionApi} from './asignacion-camion-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import { CatalogApi } from '../../catalogos/catalog-api';
import { Camion } from '../../catalogos/catalog.models';
import { Order } from '../compartido/operaciones.models';
import { errorMessage } from '../../../core/http/api-error';
@Component({
  selector: 'app-truck-assignment',
  imports: [ReactiveFormsModule],
  styleUrl: '../compartido/operaciones.scss',
  templateUrl: './truck-assignment.html',
})
export class TruckAssignment {
  private readonly asignacionCamionApi = inject(AsignacionCamionApi);
private readonly pedidosApi = inject(PedidosApi);
  private readonly catalog = inject(CatalogApi);
  private readonly destroy = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly orders = signal<Order[]>([]);
  readonly trucks = signal<Camion[]>([]);
  readonly selected = signal<number[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly reviewing = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly form = this.fb.group({
    idCamion: [0, Validators.min(1)],
    turno: ['', Validators.required],
    ruta: ['', Validators.required],
    observaciones: [''],
  });
  constructor() {
    this.load();
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.reviewing.set(false));
  }
  load() {
    this.reviewing.set(false);
    this.selected.set([]);
    this.loading.set(true);
    this.error.set('');
    forkJoin({ orders: this.pedidosApi.orders(), trucks: this.catalog.list('camiones') })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (r) => {
          this.orders.set(r.orders.filter((o) => o.estado === 'Listo para Despacho'));
          this.trucks.set(r.trucks.filter((t) => t.estado === 'Disponible'));
        },
        error: (e) => {
          this.orders.set([]);
          this.trucks.set([]);
          this.error.set(errorMessage(e));
        },
      });
  }
  toggle(id: number) {
    if (this.busy() || this.loading() || !this.orders().some((order) => order.idOrden === id))
      return;
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    this.reviewing.set(false);
  }
  truckLabel() {
    return this.trucks().find((t) => t.idCamion === this.form.controls.idCamion.value)?.placa;
  }
  readonly selectedTruck = computed(() =>
    this.trucks().find((t) => t.idCamion === this.form.controls.idCamion.value) ?? null,
  );
  readonly totalWeight = computed(() =>
    this.selected().reduce((sum, id) => {
      const order = this.orders().find((o) => o.idOrden === id);
      return sum + (order?.montoTotal ?? 0);
    }, 0),
  );
  readonly totalBultos = computed(() => this.selected().length);
  readonly capacityOk = computed(() => {
    const truck = this.selectedTruck();
    if (!truck) return false;
    if (truck.capacidadMaximaBultos !== null && this.totalBultos() > truck.capacidadMaximaBultos) return false;
    if (truck.capacidadMaximaKg !== null && this.totalWeight() > truck.capacidadMaximaKg) return false;
    return true;
  });
  review() {
    const data = this.form.getRawValue();
    if (
      this.loading() ||
      this.busy() ||
      this.selected().some((id) => !this.orders().some((order) => order.idOrden === id)) ||
      this.form.invalid ||
      !data.turno.trim() ||
      !data.ruta.trim() ||
      !this.selected().length ||
      !this.truckLabel()
    ) {
      this.error.set(
        'Selecciona un camión disponible con conductor, al menos un pedido e indica turno y ruta.',
      );
      return;
    }
    if (!this.capacityOk()) {
      this.error.set(
        'La carga supera la capacidad del camión. Verifica el peso total y la cantidad de bultos.',
      );
      return;
    }
    this.error.set('');
    this.reviewing.set(true);
  }
  save() {
    if (this.busy() || !this.reviewing()) return;
    this.reviewing.set(false);
    this.review();
    if (!this.reviewing()) return;
    this.busy.set(true);
    this.error.set('');
    this.asignacionCamionApi.assignTruck({ ...this.form.getRawValue(), ordenesIds: this.selected() })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.message.set('Pedidos asignados al camión.');
          this.form.reset();
          this.load();
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
  }
}


