import { Subject, combineLatest, startWith, switchMap, catchError, of, tap } from 'rxjs';
import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {PedidosApi} from '../../registrar-pedido/pedidos-api';
import { Order } from '../operaciones.models';
import { errorMessage } from '../../../../core/http/api-error';

@Component({
  imports: [RouterLink,CurrencyPipe],
  selector: 'app-order-board',
  styleUrl: '../operaciones.scss',
  templateUrl: './order-board.html',
})
export class OrderBoard {
  private readonly pedidosApi = inject(PedidosApi); readonly route=inject(ActivatedRoute);
  readonly config=signal(this.route.snapshot.data); readonly orders=signal<Order[]>([]);
  readonly loading=signal(false); readonly error=signal(''); readonly query=signal(''); readonly state=signal('');
  readonly states=computed(()=>[...new Set(this.orders().map(o=>o.estado))].sort());
  readonly filtered=computed(()=>{const q=this.query().trim().toLocaleLowerCase();return this.orders().filter(o=>(!this.state()||o.estado===this.state())&&`${o.numeroOrden} ${o.razonSocialCliente??''} ${o.nombreCliente??''}`.toLocaleLowerCase().includes(q));});
  private readonly refresh = new Subject<void>();
  constructor() {
    combineLatest([
      this.route.data.pipe(tap(data => { this.config.set(data); this.query.set(''); this.state.set(''); })),
      this.refresh.pipe(startWith(undefined)),
    ]).pipe(
      switchMap(() => {
        this.orders.set([]); this.loading.set(true); this.error.set('');
        return this.pedidosApi.orders().pipe(catchError(error => { this.error.set(errorMessage(error)); return of([] as Order[]); }));
      }),
      tap(rows => {
        this.orders.set(rows); this.loading.set(false);
        if (this.state() && !rows.some(row => row.estado === this.state())) this.state.set('');
      }),
      takeUntilDestroyed(),
    ).subscribe();
  }
  load() { this.refresh.next(); }
}

