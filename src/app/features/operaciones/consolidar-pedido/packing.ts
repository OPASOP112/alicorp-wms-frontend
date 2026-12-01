import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {ConsolidacionApi} from './consolidacion-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import { Order, PackageResult } from '../compartido/operaciones.models';
import type {VerificacionProductoResponseDTO} from './api.models';
import {HttpErrorResponse} from '@angular/common/http';
import { errorMessage } from '../../../core/http/api-error';
@Component({
  selector: 'app-packing',
  imports: [ReactiveFormsModule],
  styleUrl: '../compartido/operaciones.scss',
  templateUrl: './packing.html',
})
export class Packing {
  private readonly consolidacionApi = inject(ConsolidacionApi);
private readonly pedidosApi = inject(PedidosApi);
  private readonly destroy = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly verification = signal<VerificacionProductoResponseDTO[]>([]);
  readonly verificationReady = signal(false);
  readonly fullyVerified = computed(() => this.verificationReady() && this.verification().length > 0 && this.verification().every(row => row.cantidadVerificada === row.cantidadSolicitada));
  readonly scanProductId = this.fb.control(0, [Validators.required, Validators.min(1)]);
  readonly scanQuantity = this.fb.control(1, [Validators.required,Validators.min(1),Validators.max(2147483647)]);
  readonly orders = signal<Order[]>([]);
  readonly selected = signal<Order | null>(null);
  readonly labelImage = viewChild<ElementRef<HTMLImageElement>>('labelImage');
  readonly printing = signal(false);
  readonly recoveredLabels = signal<PackageResult[]>([]);
  readonly result = signal<PackageResult | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly form = this.fb.group({
    pesoTotal: [0, [Validators.required, Validators.min(0.001)]],
    observaciones: [''],
    checked: [false, Validators.requiredTrue],
  });
  constructor() {
    this.load();
  }
  load() {
    if (this.loading()) return;
    this.selected.set(null);
    this.loading.set(true);
    this.error.set('');
    this.pedidosApi.orders()
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (rows) =>
          this.orders.set(
            rows.filter((o) => ['En Consolidación', 'Listo para Consolidar'].includes(o.estado)),
          ),
        error: (e) => {
          this.orders.set([]);
          this.error.set(errorMessage(e));
        },
      });
  }
  recoverLabels(id: number) {
    if (this.busy()) return;
    if (!Number.isSafeInteger(id) || id < 1) { this.error.set('Indica un ID de pedido válido.'); return; }
    this.busy.set(true); this.error.set(''); this.result.set(null); this.recoveredLabels.set([]);
    this.consolidacionApi.labels(id).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy.set(false)))
      .subscribe({next: labels => {
        this.recoveredLabels.set(labels);
        if (!labels.length) this.error.set('Este pedido no tiene bultos registrados.');
      }, error: e => this.error.set(errorMessage(e))});
  }
  async printLabel() {
    const label = this.result();
    if (!label?.codigoBarrasBase64 || this.printing()) return;
    const image = this.labelImage()?.nativeElement;
    if (!image) { this.error.set('Espera a que la etiqueta esté visible antes de imprimir.'); return; }
    this.printing.set(true); this.error.set('');
    try {
      if (typeof image.decode === 'function') await image.decode();
      if (!image.complete || image.naturalWidth === 0) throw new Error('Imagen no disponible');
      if (this.result()?.idBulto !== label.idBulto) return;
      document.body.classList.add('wms-label-printing');
      window.print();
    } catch { this.error.set('No se pudo preparar la imagen de la etiqueta. Recupérala nuevamente antes de imprimir.'); }
    finally { document.body.classList.remove('wms-label-printing'); this.printing.set(false); }
  }
  refreshVerification() {
    const order = this.selected(); if (!order || this.busy()) return;
    this.busy.set(true); this.verificationReady.set(false); this.verification.set([]); this.error.set('');
    this.consolidacionApi.verification(order.idOrden).pipe(takeUntilDestroyed(this.destroy),finalize(() => this.busy.set(false)))
      .subscribe({next: rows => {this.updateVerification(rows); this.verificationReady.set(true);},error: e => this.error.set(errorMessage(e))});
  }
  selectedVerification(): VerificacionProductoResponseDTO | undefined {
    return this.verification().find(row => row.idProducto === this.scanProductId.value);
  }
  remainingForSelected(): number {
    const row = this.selectedVerification();
    return row ? Math.max(0, row.cantidadSolicitada - row.cantidadVerificada) : 0;
  }
  confirmVerification() {
    const order = this.selected();
    const row = this.selectedVerification();
    const quantity = this.scanQuantity.value;
    if (!order || this.busy() || !this.verificationReady()) return;
    const remaining = this.remainingForSelected();
    if (!row || remaining <= 0) {this.error.set('Selecciona un producto pendiente de confirmar.'); return;}
    if (this.scanQuantity.invalid || !Number.isSafeInteger(quantity) || quantity > remaining) {
      this.error.set(`Indica una cantidad entera entre 1 y ${remaining}.`);
      return;
    }
    this.busy.set(true); this.error.set('');
    this.message.set('');
    this.consolidacionApi.scan(order.idOrden,{codigo:row.codigoGtin,cantidad:quantity,cantidadEsperada:row.cantidadVerificada})
      .pipe(takeUntilDestroyed(this.destroy),finalize(() => this.busy.set(false))).subscribe({
        next: rows => {
          this.updateVerification(rows);
          this.verificationReady.set(true);
          this.message.set('Cantidad confirmada y registrada por el servidor.');
        },
        error: e => {
          this.verificationReady.set(false);
          this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e));
        }
      });
  }
  private updateVerification(rows: VerificacionProductoResponseDTO[]) {
    const selectedId = this.scanProductId.value;
    const pending = rows.find(row => row.idProducto === selectedId && row.cantidadVerificada < row.cantidadSolicitada)
      ?? rows.find(row => row.cantidadVerificada < row.cantidadSolicitada);
    this.verification.set(rows);
    this.scanProductId.setValue(pending?.idProducto ?? 0);
    this.scanQuantity.setValue(1);
  }
  select(order: Order) {
    if (this.busy() || this.loading() || !this.orders().some(candidate => candidate.idOrden === order.idOrden)) return;
    this.selected.set(order);
    this.form.reset(); this.scanProductId.setValue(0); this.scanQuantity.setValue(1);
    this.error.set(''); this.refreshVerification();
  }
  save() {
    const order = this.selected();
    if (!order || this.busy() || this.loading() || !this.orders().some(candidate => candidate.idOrden === order.idOrden)) return;
    if (!this.fullyVerified()) {this.error.set('Confirma todos los productos y cantidades antes de empaquetar.'); return;}
    const data = this.form.getRawValue();
    if (this.form.invalid || !Number.isFinite(data.pesoTotal)) {
      this.error.set('Indica un peso positivo y confirma la revisión del contenido.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.consolidacionApi.pack(order.idOrden, { pesoTotal: data.pesoTotal, observaciones: data.observaciones })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.selected.set(null);
          this.load();
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
  }
}



