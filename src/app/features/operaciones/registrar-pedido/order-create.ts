import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {DOCUMENT, CurrencyPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {catchError, debounceTime, finalize, forkJoin, of, Subject, switchMap } from 'rxjs';
import {CatalogosConsultaApi} from '../compartido/catalogos-consulta-api';
import {PedidosApi} from './pedidos-api';
import { Customer, Product } from '../compartido/operaciones.models';
import { errorMessage } from '../../../core/http/api-error';
@Component({
  selector: 'app-order-create',
  host: { '(window:beforeunload)': 'beforeUnload($event)' },
  imports: [ReactiveFormsModule, CurrencyPipe, RouterLink],
  styleUrl: '../compartido/operaciones.scss',
  templateUrl: './order-create.html',
})
export class OrderCreate {
  private readonly catalogosConsultaApi = inject(CatalogosConsultaApi);
private readonly pedidosApi = inject(PedidosApi);
  private readonly destroy = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  readonly draftId = this.route.snapshot.paramMap.get('id') === null ? null : Number(this.route.snapshot.paramMap.get('id'));
  readonly draftNumber = signal('');
  readonly uncertain = signal(false);
  private baseline = '';
  private snapshot(): string { return JSON.stringify({form: this.form.getRawValue(), lines: this.lines().map(l => [l.product.idProducto, l.quantity])}); }
  readonly form = this.fb.group({
    idCliente: [0, Validators.min(1)],
    prioridad: ['', Validators.maxLength(10)],
    observaciones: ['', Validators.maxLength(255)],
  });
  readonly customers = signal<Customer[]>([]);
  readonly products = signal<Product[]>([]);
  readonly customerQuery = signal('');
  readonly customerSearchError = signal('');
  private readonly customerSearch = new Subject<string>();
  readonly lines = signal<{ product: Product; quantity: number }[]>([]);
  readonly loading = signal(false);
  readonly ready = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly toastMessage = signal('');
  readonly reviewing = signal(false);
  private readonly saved = signal(false);
  /** CU-002 paso 6 / RNF-14: el stock informado por la API bloquea la confirmación (excepción E5). */
  private exceedsStock(line: { product: Product; quantity: number }): boolean {
    const stock = line.product.stockDisponible;
    return typeof stock === 'number' && Number.isFinite(stock) && line.quantity > stock;
  }
  readonly stockExceededLines = computed(() => this.lines().filter((line) => this.exceedsStock(line)));
  readonly hasStockExceeded = computed(() => this.stockExceededLines().length > 0);
  /** CU-002 E3: cantidad máxima disponible sugerida para ajustar la línea. */
  maxSuggested(line: { product: Product; quantity: number }): number | null {
    return this.exceedsStock(line) ? line.product.stockDisponible : null;
  }
  /** CU-002 RF-05: Datos del cliente seleccionado (auto-fill dirección/teléfono) */
  readonly selectedCustomerData = computed(() =>
    this.customers().find(c => c.idCliente === this.form.controls.idCliente.value) ?? null,
  );
  hasUnsavedChanges(): boolean {
    const value = this.form.getRawValue();
    if (this.draftId !== null) return !this.saved() && this.ready() && this.snapshot() !== this.baseline;
    return !this.saved() && (this.lines().length > 0 || value.idCliente !== 0 || !!value.prioridad.trim() || !!value.observaciones.trim());
  }
  beforeUnload(event: BeforeUnloadEvent): void {
    if (this.busy() || this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  readonly refreshingStock=signal(false);readonly stockMessage=signal('');private readonly document=inject(DOCUMENT);
  readonly total = computed(() =>
    this.lines().reduce((sum, l) => sum + l.product.precio * l.quantity, 0),
  );
  readonly filteredCustomers = computed(() => {
    const q = this.customerQuery().trim().toLowerCase();
    return this.customers().filter((c) =>
      `${c.razonSocial ?? ''} ${c.nombre ?? ''} ${c.apellido ?? ''} ${c.ruc ?? ''} ${c.dni ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  });
  constructor() {
    this.loadCatalogs();
    const stockTimer=setInterval(()=>{if(this.document.visibilityState!=='hidden')this.refreshSelectedStock();},15000);
    this.destroy.onDestroy(()=>clearInterval(stockTimer));
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.reviewing.set(false));
    // CU-002 RF-06 / RNF-19/20/21: búsqueda de cliente en servidor con debounce, hasta 50 resultados.
    this.customerSearch
      .pipe(
        debounceTime(300),
        switchMap((q) =>
          this.catalogosConsultaApi.customers(q).pipe(
            catchError(() => {
              this.customerSearchError.set('No se pudo buscar clientes. Reintenta la búsqueda o revisa tu conexión.');
              return of([] as Customer[]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe((list) => this.applyCustomerResults(list));
  }
  /** CU-002 RF-06 / RNF-19/20/21: consulta de clientes contra el servidor (hasta 50 resultados). */
  searchCustomers(value: string): void {
    this.customerQuery.set(value);
    this.customerSearchError.set('');
    this.customerSearch.next(value.trim());
    this.reviewing.set(false);
  }
  /** CU-002: conserva el cliente seleccionado aunque la nueva búsqueda no lo devuelva. */
  private applyCustomerResults(list: Customer[]): void {
    const active = list.filter((c) => c.estado);
    const selected = Number(this.form.controls.idCliente.value);
    const current = this.customers().find((c) => c.idCliente === selected);
    if (selected > 0 && current && !active.some((c) => c.idCliente === selected)) active.unshift(current);
    this.customers.set(active);
  }
  loadCatalogs() {
    if (this.loading() || this.busy()) return;
    if (this.draftId !== null && (!Number.isSafeInteger(this.draftId) || this.draftId < 1)) {
      this.error.set('Identificador de borrador inválido.'); return;
    }
    this.loading.set(true); this.ready.set(false); this.error.set('');
    forkJoin({ customers: this.catalogosConsultaApi.customers(), products: this.catalogosConsultaApi.products(), draft: this.draftId === null ? of(null) : this.pedidosApi.order(this.draftId) })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (r) => {
          this.applyCustomerResults(r.customers);
          this.products.set(r.products.filter((p) => p.estado));
          if (r.draft) {
            if (r.draft.estado !== 'Borrador') {
              this.error.set('Este pedido ya no es un borrador. Vuelve al detalle para consultar su estado.');
              this.loading.set(false); return;
            }
            this.draftNumber.set(r.draft.numeroOrden);
            this.form.patchValue({idCliente: r.draft.idCliente, prioridad: r.draft.prioridad ?? '', observaciones: r.draft.observaciones ?? ''});
            this.lines.set(r.draft.detalles.map(d => ({product: r.products.find(p => p.idProducto === d.idProducto) ?? {
              idProducto: d.idProducto, nombre: d.nombreProducto, precio: d.precioUnitario,
              codigoGtin: d.codigoGtin, stockDisponible: null, estado: false,
            }, quantity: d.cantidadSolicitada})));
            this.baseline = this.snapshot();
            this.reviewing.set(false);
            this.uncertain.set(false);
          }
          this.ready.set(true);
          this.loading.set(false);
        },
        error: (e) => {
          this.error.set(errorMessage(e));
          this.loading.set(false);
        },
      });
    
  }
  refreshSelectedStock(){
    if(!this.ready()||this.loading()||this.busy()||this.uncertain()||this.refreshingStock()||!this.lines().length)return;
    const ids=this.lines().map(line=>line.product.idProducto);this.refreshingStock.set(true);
    forkJoin(ids.map(id=>this.catalogosConsultaApi.product(id))).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.refreshingStock.set(false))).subscribe({
      next:rows=>{let changed=false;const updated=new Map(rows.map(row=>[row.idProducto,row]));
        this.lines.update(lines=>lines.map(line=>{const product=updated.get(line.product.idProducto);if(!product)return line;if(product.precio!==line.product.precio||product.stockDisponible!==line.product.stockDisponible||product.estadoStock!==line.product.estadoStock||product.estado!==line.product.estado||product.codigoGtin!==line.product.codigoGtin)changed=true;return {...line,product};}));
        this.products.update(products=>products.map(product=>updated.get(product.idProducto)??product).filter(product=>product.estado));
        if(changed){this.reviewing.set(false);this.stockMessage.set('Cambió el stock, precio o estado de un producto. Revisa nuevamente el pedido; se conservaron tus cantidades y datos.');}
        else this.stockMessage.set('Stock y precios de los productos seleccionados consultados. La disponibilidad definitiva se valida al confirmar.');
      },error:()=>this.stockMessage.set('No se pudo actualizar el stock. Los valores mostrados pueden estar desactualizados; reintenta antes de confirmar.')
    });
  }
  selectedCustomer() {
    const c = this.customers().find((c) => c.idCliente === this.form.controls.idCliente.value);
    return c?.razonSocial || c?.nombre || '';
  }
  /** CU-002 paso 7 / RNF-24: semáforo de stock (verde = suficiente, amarillo = bajo, rojo = sin stock). */
 getStockStatus(line: { product: Product; quantity: number }): 'Verde' | 'Amarillo' | 'Rojo' {
  const rawStock = line.product.stockDisponible;
  const stock = rawStock === null || rawStock === undefined ? null : Number(rawStock);
  const qty = Number(line.quantity);
  // CU-002 paso 6 / E5: la cantidad solicitada por encima del stock informado bloquea la confirmación.
  if (stock !== null && Number.isFinite(stock) && qty > stock) return 'Rojo';
  // RNF-24: el backend informa el semáforo (estadoStock); el frontend lo presenta tal cual.
  switch (line.product.estadoStock) {
    case 'SIN_STOCK': return 'Rojo';
    case 'BAJO_STOCK': return 'Amarillo';
    case 'DISPONIBLE': return 'Verde';
  }
  // Fallback local solo si la API no informa estadoStock.
  if (stock === null || !Number.isFinite(stock)) return 'Verde';
  if (stock <= 0) return 'Rojo';
  const minimo = Number(line.product.stockMinimo);
  if (Number.isFinite(minimo) && minimo > 0 && stock <= minimo) return 'Amarillo';
  return 'Verde';
}
  /** CU-002 paso 7 / RNF-24: clase CSS del semáforo de stock. */
  stockStatusClass(line: { product: Product; quantity: number }): string {
    const status = this.getStockStatus(line);
    return status === 'Rojo' ? 'stock-rojo' : status === 'Amarillo' ? 'stock-amarillo' : 'stock-verde';
  }
  add(id: number, quantity: number) {
    this.error.set('');
    const product = this.products().find((p) => p.idProducto === id);
    if (!product || !Number.isSafeInteger(quantity) || quantity < 1) {
      this.error.set('Selecciona un producto y una cantidad entera mayor a cero.');
      return;
    }
    const existing = this.lines().find((l) => l.product.idProducto === id);
    const total = (existing?.quantity ?? 0) + quantity;
    if (
      !Number.isSafeInteger(total) ||
      (this.draftId === null && product.stockDisponible !== null && total > product.stockDisponible)
    ) {
      this.error.set('La cantidad supera el stock disponible informado.');
      return;
    }
    this.lines.update((ls) =>
      existing
        ? ls.map((l) => (l.product.idProducto === id ? { ...l, quantity: total } : l))
        : [...ls, { product, quantity }],
    );
    this.reviewing.set(false);
  }
  setQuantity(id: number, quantity: number): string {
    const previous = String(this.lines().find(l => l.product.idProducto === id)?.quantity ?? '');
    if (this.busy() || this.uncertain()) return previous;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 2147483647) {
      this.error.set('La cantidad debe ser un entero entre 1 y 2147483647.'); return previous;
    }
    this.lines.update(ls => ls.map(l => l.product.idProducto === id ? {...l, quantity} : l));
    const line = this.lines().find(l => l.product.idProducto === id);
    this.stockMessage.set(line && this.exceedsStock(line)
      ? `La cantidad de ${line.product.nombre} supera el stock informado (${line.product.stockDisponible}). Ajusta la cantidad a la máxima disponible o retira el producto: no se puede confirmar con stock insuficiente.`
      : '');
    this.error.set(''); this.reviewing.set(false);
    return String(quantity);
  }
  remove(id: number) {
    this.lines.update((ls) => ls.filter((l) => l.product.idProducto !== id));
    this.reviewing.set(false);
  }
  review() {
    this.form.markAllAsTouched();
    if (this.form.controls.prioridad.hasError('maxlength') || this.form.controls.observaciones.hasError('maxlength')) {
      this.error.set('La prioridad admite hasta 10 caracteres y las observaciones hasta 255.');
      return;
    }
    if(this.refreshingStock()){this.error.set('Espera a que termine la actualización de stock antes de revisar.');return;}
    if (!this.ready() || this.form.invalid || !this.selectedCustomer() || !this.lines().length) {
      this.error.set('Selecciona un cliente y agrega al menos un producto.');
      return;
    }
    if (this.lines().some(l => !l.product.estado)) {
      this.error.set('Retira los productos inactivos o no disponibles antes de guardar.'); return;
    }
    const exceeded = this.stockExceededLines();
    if (exceeded.length) {
      this.error.set('No se puede continuar con stock insuficiente. Ajusta la cantidad a la máxima disponible o elimina los productos: '
        + exceeded.map(l => `${l.product.nombre} (solicitó ${l.quantity}, disponible ${l.product.stockDisponible})`).join('; ') + '.');
      return;
    }
    this.error.set('');
    this.reviewing.set(true);
  }
  save(draft: boolean) {
    if (
      this.busy() ||
      this.refreshingStock() ||
      this.uncertain() ||
      this.hasStockExceeded() ||
      !this.ready() ||
      !this.reviewing() ||
      this.form.invalid ||
      !this.selectedCustomer() ||
      !this.lines().length
    )
      return;
    this.busy.set(true);
    this.error.set('');
    const request = {
          ...this.form.getRawValue(),
          detalles: this.lines().map((l) => ({
            idProducto: l.product.idProducto,
            cantidad: l.quantity,
          })),
        };
    const operation = this.draftId === null ? this.pedidosApi.createOrder(request, draft)
      : draft ? this.pedidosApi.updateDraft(this.draftId, request) : this.pedidosApi.confirmDraft(this.draftId, request);
    operation.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy.set(false))).subscribe({
        next: (o) => {
          this.saved.set(true);
          this.busy.set(false);
          this.toastMessage.set('Pedido ' + o.numeroOrden + ' confirmado exitosamente.');
          void this.router.navigate(['/ventas/pedidos', o.idOrden]);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string'
            ? e.error.error : errorMessage(e));
          if (this.draftId !== null && (e.status === 0 || e.status >= 500)) this.uncertain.set(true);
        },
      });
  }
}





