import {Component,DestroyRef,computed,inject,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {NonNullableFormBuilder,ReactiveFormsModule,Validators} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {catchError,finalize,forkJoin,of,switchMap} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {AuthService} from '../../../core/auth/auth-service';
import {errorMessage} from '../../../core/http/api-error';
import {CatalogApi} from '../../catalogos/catalog-api';
import {CamionResponseDTO} from '../../catalogos/api.models';
import {PlanRutaApi} from './plan-ruta-api';
import {ParadaRepartoResponseDTO,PedidoRutaResponseDTO} from './api.models';
@Component({selector:'app-plan-ruta',imports:[ReactiveFormsModule,RouterLink,DatePipe],templateUrl:'./plan-ruta.html',styleUrls:['../../operaciones/compartido/operaciones.scss','./plan-ruta.scss']})
export class PlanRuta {
 private readonly api=inject(PlanRutaApi);private readonly catalog=inject(CatalogApi);private readonly destroy=inject(DestroyRef);
 readonly manager=computed(()=>['ADMINISTRADOR','ENCARGADO_DE_ALMACEN'].includes(this.auth.session()?.rol??''));
 private readonly auth=inject(AuthService);
 readonly stops=signal<ParadaRepartoResponseDTO[]>([]);readonly trucks=signal<CamionResponseDTO[]>([]);readonly candidates=signal<PedidoRutaResponseDTO[]>([]);readonly sequence=signal<number[]>([]);
 readonly loading=signal(false);readonly saving=signal(false);readonly error=signal('');readonly notice=signal('');
 readonly form=inject(NonNullableFormBuilder).group({idCamion:[0,[Validators.required,Validators.min(1)]],fechaRuta:[localToday(),Validators.required]});
 constructor(){this.form.controls.idCamion.valueChanges.pipe(switchMap(id=>{this.sequence.set([]);this.candidates.set([]);return this.manager()&&id>0?this.api.pendingTruck(id).pipe(catchError(e=>{this.error.set(errorMessage(e));return of([] as PedidoRutaResponseDTO[]);})):of([] as PedidoRutaResponseDTO[]);}),takeUntilDestroyed()).subscribe(rows=>this.candidates.set(rows));this.load();}
 load(){if(this.loading()||this.saving())return;this.loading.set(true);this.error.set('');
  forkJoin({stops:this.api.stops(),trucks:this.manager()?this.catalog.list('camiones'):of([] as CamionResponseDTO[])}).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({next:r=>{this.stops.set(r.stops);this.trucks.set(r.trucks.filter(t=>t.estado==='Disponible'||t.estado==='En Ruta'));this.sequence.set([]);this.form.controls.idCamion.setValue(0);},error:e=>this.error.set(errorMessage(e))});
 }
 toggle(id:number,checked:boolean){if(this.saving())return;this.sequence.update(ids=>checked?[...ids.filter(x=>x!==id),id]:ids.filter(x=>x!==id));}
 move(index:number,offset:number){if(this.saving())return;const ids=[...this.sequence()];const next=index+offset;if(index<0||next<0||next>=ids.length)return;[ids[index],ids[next]]=[ids[next],ids[index]];this.sequence.set(ids);}
 label(id:number){return this.candidates().find(o=>o.idOrden===id)?.numeroOrden??String(id);}
 save(){if(!this.manager()||this.saving()||this.form.invalid||!this.sequence().length)return;this.saving.set(true);this.error.set('');this.notice.set('');
  this.api.plan({...this.form.getRawValue(),ordenesIds:this.sequence()}).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.saving.set(false))).subscribe({next:rows=>{this.stops.update(old=>[...old,...rows]);this.sequence.set([]);this.candidates.set([]);this.notice.set('Secuencia de paradas guardada.');},error:e=>this.error.set(e instanceof HttpErrorResponse&&typeof e.error?.error==='string'?e.error.error:errorMessage(e))});
 }
}
function localToday(){const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;}
