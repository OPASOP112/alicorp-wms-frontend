import {Component,DestroyRef,inject,signal} from '@angular/core';
import {NonNullableFormBuilder,ReactiveFormsModule,Validators} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {finalize} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {CatalogApi} from '../../../catalogos/catalog-api';
import {CamionResponseDTO} from '../../../catalogos/api.models';
import {CargaBultoResponseDTO} from '../api.models';
import {DespachoApi} from '../despacho-api';
import {errorMessage} from '../../../../core/http/api-error';
@Component({selector:'app-verificar-carga',imports:[ReactiveFormsModule],templateUrl:'./verificar-carga.html',styleUrl:'../../compartido/operaciones.scss'})
export class VerificarCarga {
 private readonly api=inject(DespachoApi);private readonly catalog=inject(CatalogApi);private readonly destroy=inject(DestroyRef);
 readonly trucks=signal<CamionResponseDTO[]>([]);readonly rows=signal<CargaBultoResponseDTO[]>([]);
 readonly busy=signal(false);readonly ready=signal(false);readonly error=signal('');readonly message=signal('');
 readonly selectedId=signal<number|null>(null);
 readonly selectedPackageId=signal<number|null>(null);
 readonly form=inject(NonNullableFormBuilder).group({idCamion:[0,Validators.min(1)]});
 constructor(){this.loadTrucks();this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(()=>{this.ready.set(false);this.rows.set([]);this.selectedId.set(null);this.selectedPackageId.set(null);});}
 loadTrucks(){this.catalog.list('camiones').pipe(takeUntilDestroyed(this.destroy)).subscribe({next:trucks=>this.trucks.set(trucks),error:e=>this.error.set(errorMessage(e))});}
 load(){
  if(this.busy()||this.form.invalid)return;
  const id=this.form.controls.idCamion.value;
  if(!this.trucks().some(t=>t.idCamion===id))return;
  this.busy.set(true);this.ready.set(false);this.rows.set([]);this.selectedId.set(id);this.selectedPackageId.set(null);this.error.set('');this.message.set('');
  this.api.loadManifest(id).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({
   next:rows=>{this.rows.set(rows);this.ready.set(true);this.selectNextPackage();},
   error:e=>this.error.set(errorMessage(e))
  });
 }
 pendingPackages(){return this.rows().filter(row=>!row.cargado);}
 selectedPackage(){return this.rows().find(row=>row.idBulto===this.selectedPackageId()&&!row.cargado);}
 selectPackage(event:Event){
  const value=(event.target as HTMLSelectElement).value;
  const id=Number(value);
  this.selectedPackageId.set(this.pendingPackages().some(row=>row.idBulto===id)?id:null);
 }
 confirmLoad(){
  const truckId=this.selectedId();
  const pack=this.selectedPackage();
  if(truckId===null||this.busy()||!this.ready())return;
  if(!pack){this.error.set('Selecciona un bulto pendiente de cargar.');return;}
  this.busy.set(true);this.error.set('');this.message.set('');
  this.api.loadPackage(truckId,{codigoBulto:pack.codigoBulto}).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({
   next:loaded=>{
    this.rows.update(rows=>rows.map(row=>row.idBulto===loaded.idBulto?loaded:row));
    this.selectNextPackage();
    this.message.set(`La carga del bulto ${loaded.codigoBulto} quedó registrada por el servidor.`);
   },
   error:e=>{
    this.ready.set(false);
    this.error.set(e instanceof HttpErrorResponse&&e.status===400&&typeof e.error?.error==='string'?e.error.error:errorMessage(e));
   }
  });
 }
 private selectNextPackage(){
  const current=this.selectedPackageId();
  const pending=this.pendingPackages();
  const selected=pending.find(row=>row.idBulto===current)??pending[0];
  this.selectedPackageId.set(selected?.idBulto??null);
 }
}
