import {Component,DestroyRef,inject,signal} from '@angular/core';
import {NonNullableFormBuilder,ReactiveFormsModule,Validators} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {finalize} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {errorMessage} from '../../../../core/http/api-error';
import {ResolucionIncidenciasApi} from './resolucion-incidencias-api';
import {IncidenciaResponseDTO} from '../api.models';
@Component({selector:'app-resolver-incidencias',imports:[ReactiveFormsModule],templateUrl:'./resolver-incidencias.html',styleUrl:'../../compartido/operaciones.scss'})
export class ResolverIncidencias {
 private readonly api=inject(ResolucionIncidenciasApi);
 private readonly destroy=inject(DestroyRef);
 readonly rows=signal<IncidenciaResponseDTO[]>([]);
 readonly selected=signal<IncidenciaResponseDTO|null>(null);
 readonly busy=signal(false); readonly error=signal(''); readonly message=signal(''); readonly reviewing=signal(false);
 readonly form=inject(NonNullableFormBuilder).group({observaciones:['',[Validators.required,Validators.maxLength(255)]]});
 constructor(){this.load();this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(()=>this.reviewing.set(false));}
 load(){if(this.busy())return;this.busy.set(true);this.rows.set([]);this.error.set('');
  this.api.pending().pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:rows=>this.rows.set(rows),error:e=>this.error.set(errorMessage(e))});}
 select(row:IncidenciaResponseDTO){if(this.busy())return;this.selected.set(row);this.form.reset();this.reviewing.set(false);this.message.set('');}
 review(){if(this.form.invalid||!this.form.controls.observaciones.value.trim()) {this.error.set('Describe la solución en un máximo de255caracteres.');return;}this.error.set('');this.reviewing.set(true);}
 confirm(){const row=this.selected();if(!row?.idIncidencia||!this.reviewing()||this.busy()||this.form.invalid)return;
  this.busy.set(true);this.error.set('');this.api.resolve(row.idIncidencia,{observaciones:this.form.controls.observaciones.value.trim()})
    .pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:()=>{this.rows.update(rows=>rows.filter(i=>i.idIncidencia!==row.idIncidencia));this.selected.set(null);this.reviewing.set(false);this.message.set('Incidencia resuelta. Las cantidades y el stock no se modificaron.');},error:e=>{this.reviewing.set(false);this.error.set(e instanceof HttpErrorResponse&&e.status===400&&typeof e.error?.error==='string'?e.error.error:errorMessage(e));}});
 }
}
