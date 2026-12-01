import {Component,DestroyRef,effect,inject,signal} from '@angular/core';
import {DOCUMENT} from '@angular/common';
import {RouterLink} from '@angular/router';
import {catchError,EMPTY,exhaustMap,filter,merge,Subject,timer} from 'rxjs';
import {AvisosApi} from './avisos-api';
import {NotificacionResponseDTO} from './api.models';
import {AuthService} from '../auth/auth-service';
@Component({selector:'app-avisos',imports:[RouterLink],templateUrl:'./avisos.html',styleUrl:'./avisos.scss'})
export class Avisos {
 private readonly api=inject(AvisosApi);
 private readonly auth=inject(AuthService);
 private readonly document=inject(DOCUMENT);
 private readonly refresh=new Subject<void>();
 readonly rows=signal<NotificacionResponseDTO[]>([]);
 readonly failed=signal(false);
 readonly expanded=signal(false);
 constructor(){
  effect(onCleanup=>{
   const session=this.auth.session();this.rows.set([]);this.failed.set(false);
   if(!session)return;
   const sub=merge(timer(0,15000),this.refresh).pipe(
    filter(()=>this.document.visibilityState!=='hidden'),
    exhaustMap(()=>this.api.pending().pipe(catchError(()=>{this.failed.set(true);return EMPTY;}))),
   ).subscribe(rows=>{this.rows.set(rows);this.failed.set(false);});
   onCleanup(()=>sub.unsubscribe());
  });
  inject(DestroyRef).onDestroy(()=>this.refresh.complete());
 }
 update(){this.refresh.next();}
}
