import {DeliveryConfirmation} from '../confirmar-entrega/delivery-confirmation';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Subject,
  combineLatest,
  startWith,
  switchMap,
  catchError,
  of,
  tap,
  finalize,
  Subscription,
} from 'rxjs';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {DespachoApi} from '../despachar-pedido/despacho-api';
import {PedidosApi} from '../registrar-pedido/pedidos-api';
import { Order, Waybill } from './operaciones.models';
import { errorMessage } from '../../../core/http/api-error';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/auth/auth-service';
@Component({
  selector: 'app-order-detail',
  imports: [CurrencyPipe, RouterLink, DeliveryConfirmation],
  styleUrl: './operaciones.scss',
  templateUrl: './order-detail.html',
})
export class OrderDetail {
  private readonly despachoApi = inject(DespachoApi);
private readonly pedidosApi = inject(PedidosApi);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private guideRequest?: Subscription;
  private pdfRequest?: Subscription;
  private downloadUrl: string | null = null;
  private revokeTimer?: ReturnType<typeof setTimeout>;
  readonly waybillLoading = signal(false);
  readonly waybillError = signal('');
  readonly previewUrl=signal<string|null>(null);
  readonly pdfLoading = signal(false);
  readonly pdfError = signal('');
  readonly pdfMessage = signal('');
  readonly canReadWaybill = computed(() => {
    const role = this.auth.session()?.rol ?? '';
    const state = this.order()?.estado.toLowerCase() ?? '';
    return (
      [
        'ADMINISTRADOR',
        'ENCARGADO_DE_ALMACEN',
        'OPERARIO_DE_DESPACHO',
        'CHOFER_DE_REPARTO',
      ].includes(role) &&
      ['despachado', 'en tránsito', 'entregado', 'no entregado', 'rechazado'].includes(state)
    );
  });
  readonly deliveryRoute = this.route.snapshot.data['canDeliver'] === true;
  readonly dispatchRoute = this.route.snapshot.data['canDispatch'] === true;
  readonly reviewing = signal(false);
  readonly busy = signal(false);
  readonly dispatchError = signal('');
  readonly waybill = signal<Waybill | null>(null);
  private readonly needsRefresh = signal(false);
  private currentId: number | null = null;
  readonly canDispatch = computed(() => {
    const role = this.auth.session()?.rol;
    return (
      this.dispatchRoute &&
      !this.loading() &&
      !this.busy() &&
      !this.needsRefresh() &&
      !this.waybill() &&
      (role === 'ADMINISTRADOR' || role === 'OPERARIO_DE_DESPACHO') &&
      ['camión asignado', 'asignado a camión'].includes(
        this.order()?.estado.toLocaleLowerCase() ?? '',
      )
    );
  });
  readonly back = this.route.snapshot.data['base'] as string;
  readonly notice = this.route.snapshot.data['notice'] as string;
  readonly order = signal<Order | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  private readonly refresh = new Subject<void>();
  constructor() {
    this.destroy.onDestroy(() => this.cancelGuideWork());
    combineLatest([this.route.paramMap, this.refresh.pipe(startWith(undefined))])
      .pipe(
        switchMap(([params]) => {
          this.cancelGuideWork();
          this.waybillError.set('');
          this.pdfError.set('');
          this.pdfMessage.set('');
          this.order.set(null);
          this.error.set('');
          const id = Number(params.get('id'));
          this.reviewing.set(false);
          if (this.currentId !== id) {
            this.currentId = id;
            this.waybill.set(null);
            this.dispatchError.set('');
            this.needsRefresh.set(false);
          }
          if (!Number.isSafeInteger(id) || id < 1) {
            this.loading.set(false);
            this.error.set('El identificador del pedido no es válido.');
            return of(null);
          }
          this.loading.set(true);
          return this.pedidosApi.order(id).pipe(
            catchError((error) => {
              this.waybill.set(null);
              this.error.set(errorMessage(error));
              return of(null);
            }),
          );
        }),
        tap((order) => {
          this.order.set(order);
          this.loading.set(false);
          if (order) {
            this.needsRefresh.set(false);
            if (this.canReadWaybill()) {
              this.dispatchError.set('');
              if (this.waybill()?.idOrden !== order.idOrden) this.loadWaybill();
            }
          }
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }
  load() {
    if (!this.busy()) this.refresh.next();
  }
  loadWaybill() {
    const order = this.order();
    if (!order || !this.canReadWaybill() || this.waybillLoading()) return;
    this.guideRequest?.unsubscribe();
    this.waybillLoading.set(true);
    this.waybillError.set('');
    this.guideRequest = this.despachoApi.waybill(order.idOrden)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.waybillLoading.set(false)),
      )
      .subscribe({
        next: (guide) => {
          if (this.currentId !== order.idOrden) return;
          this.waybill.set(guide);
        },
        error: (error) => {
          this.waybill.set(null);
          this.waybillError.set(
            error instanceof HttpErrorResponse && error.status === 404
              ? 'No hay una guía disponible para este pedido.'
              : errorMessage(error),
          );
        },
      });
  }
  downloadWaybill(mode:'download'|'preview'='download') {
    const order = this.order();
    const guide = this.waybill();
    if (
      !order ||
      !guide ||
      guide.idOrden !== order.idOrden ||
      !this.canReadWaybill() ||
      this.pdfLoading()
    )
      return;
    this.pdfLoading.set(true);
    this.pdfError.set('');
    this.pdfMessage.set('');
    this.releaseDownload();
    if(mode==='preview')this.clearPreview();
    this.pdfRequest = this.despachoApi.waybillPdf(order.idOrden)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.pdfLoading.set(false)),
      )
      .subscribe({
        next: (blob) => {
          if (this.currentId !== order.idOrden) return;
          if (!blob.size || blob.type.split(';')[0].toLowerCase() !== 'application/pdf') {
            this.pdfError.set(
              'El servidor no devolvió un archivo PDF válido. Inténtalo nuevamente.',
            );
            return;
          }
          if(mode==='preview'){try{this.previewUrl.set(URL.createObjectURL(blob));this.pdfMessage.set('PDF preparado. Pulsa Abrir PDF para verlo en otra pestaña; si tu navegador lo descarga, ábrelo desde Descargas.');}catch{this.pdfError.set('No se pudo preparar la vista PDF. Intenta descargar la guía.');}return;}
          const link = this.document.createElement('a');
          try {
            this.downloadUrl = URL.createObjectURL(blob);
            link.href = this.downloadUrl;
            link.download = 'guia-' + guide.idGrr + '.pdf';
            this.document.body.append(link);
            link.click();
            this.pdfMessage.set('Descarga iniciada. Revisa las descargas de tu navegador.');
            this.revokeTimer = setTimeout(() => this.releaseDownload(), 1000);
          } catch {
            this.releaseDownload();
            this.pdfError.set('No se pudo iniciar la descarga. Inténtalo nuevamente.');
          } finally {
            link.remove();
          }
        },
        error: (error) => this.pdfError.set(errorMessage(error)),
      });
  }
  private releaseDownload() {
    clearTimeout(this.revokeTimer);
    if (this.downloadUrl) URL.revokeObjectURL(this.downloadUrl);
    this.downloadUrl = null;
  }
  clearPreview(){const url=this.previewUrl();if(url)URL.revokeObjectURL(url);this.previewUrl.set(null);}
  private cancelGuideWork() {
    this.clearPreview();
    this.guideRequest?.unsubscribe();
    this.pdfRequest?.unsubscribe();
    this.releaseDownload();
  }
  reviewDispatch() {
    if (!this.canDispatch()) return;
    this.dispatchError.set('');
    this.reviewing.set(true);
  }
  dispatch() {
    const order = this.order();
    if (!order || !this.canDispatch() || !this.reviewing()) return;
    const id = order.idOrden;
    this.reviewing.set(false);
    this.busy.set(true);
    this.dispatchError.set('');
    this.needsRefresh.set(true);
    this.despachoApi.dispatch(id)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (guide) => {
          if (this.currentId !== id) return;
          this.waybill.set(guide);
          // Consultar el estado real; no descontar stock ni fabricar una transición local.
          this.refresh.next();
        },
        error: (error) => {
          if (this.currentId !== id) return;
          this.dispatchError.set(
            errorMessage(error) + ' Consulta el estado antes de volver a intentar la salida.',
          );
        },
      });
  }
}

