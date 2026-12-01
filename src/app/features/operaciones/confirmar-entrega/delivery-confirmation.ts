import {Component, DestroyRef, computed, effect, inject, input, output, signal} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {finalize} from 'rxjs';
import {EntregaApi, DeliveryRequest} from './entrega-api';
import {AuthService} from '../../../core/auth/auth-service';
import {errorMessage} from '../../../core/http/api-error';
import {Order} from '../compartido/operaciones.models';
@Component({
 selector:'app-delivery-confirmation', imports:[ReactiveFormsModule], styleUrl:'../compartido/operaciones.scss',
 templateUrl: './delivery-confirmation.html',})
export class DeliveryConfirmation {
 readonly order = input.required<Order>();
 readonly refreshRequested = output<void>();
 private readonly api = inject(EntregaApi);
 private readonly auth = inject(AuthService);
 private readonly destroy = inject(DestroyRef);
 readonly form = inject(NonNullableFormBuilder).group({
  tipo:['Total' as DeliveryRequest['tipo']], dniReceptor:['',Validators.maxLength(8)],
  nombreReceptor:['',Validators.maxLength(100)], motivoNoEntrega:['',Validators.maxLength(50)],
  descripcionNoEntrega:['',Validators.maxLength(255)]
 });
 readonly gps=signal('');readonly gpsMessage=signal('');readonly locating=signal(false);private locationRequest=0;private currentOrderId:number|null=null;
 readonly busy=signal(false); readonly reviewing=signal(false); readonly uncertain=signal(false);
 readonly saved=signal(false); readonly error=signal(''); readonly message=signal('');
 readonly allowed=computed(()=> ['ADMINISTRADOR','CHOFER_DE_REPARTO'].includes(this.auth.session()?.rol ?? '')
  && ['despachado','en tránsito'].includes(this.order().estado.toLowerCase()));
 constructor(){
  this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(()=>this.reviewing.set(false));
  effect(()=>{const id=this.order().idOrden;if(id!==this.currentOrderId){this.currentOrderId=id;this.form.reset({tipo:'Total'});this.saved.set(false);this.reviewing.set(false);this.uncertain.set(false);this.busy.set(false);this.error.set('');this.message.set('');this.clearGps();}});
 }
 captureGps(){
  if(!this.allowed()||this.busy()||this.saved()||this.locating())return;
  this.reviewing.set(false);this.gpsMessage.set('');
  if(!globalThis.isSecureContext){this.gpsMessage.set('La ubicación requiere HTTPS confiable o localhost en este dispositivo. Puedes continuar sin GPS.');return;}
  if(!navigator.geolocation){this.gpsMessage.set('Este navegador no ofrece ubicación. Puedes continuar sin GPS.');return;}
  const request=++this.locationRequest;const orderId=this.order().idOrden;this.locating.set(true);
  const current=()=>!this.destroy.destroyed&&request===this.locationRequest&&orderId===this.order().idOrden;
  navigator.geolocation.getCurrentPosition(position=>{
   if(!current())return;this.locating.set(false);
   const {latitude,longitude,accuracy}=position.coords;
   if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180){this.gpsMessage.set('El dispositivo no devolvió coordenadas válidas. Reintenta o continúa sin GPS.');return;}
   this.gps.set(latitude.toFixed(6)+','+longitude.toFixed(6));this.gpsMessage.set('Ubicación capturada'+(Number.isFinite(accuracy)?'; precisión aproximada '+Math.round(accuracy)+' m.':'.'));
  },failure=>{if(!current())return;this.locating.set(false);this.gpsMessage.set(failure.code===1?'Permiso de ubicación denegado. Puedes continuar sin GPS.':'No se pudo obtener la ubicación. Reintenta o continúa sin GPS.');},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 }
 clearGps(){this.locationRequest++;this.gps.set('');this.gpsMessage.set('');this.locating.set(false);this.reviewing.set(false);}

 private valid(): boolean {
  const v=this.form.getRawValue();
  return this.form.valid && (v.tipo==='Total'
   ? /^[0-9]{8}$/.test(v.dniReceptor) && !!v.nombreReceptor.trim()
   : v.tipo==='Rechazada' && !!v.motivoNoEntrega.trim());
 }
 review(){
  if(!this.allowed() || this.busy() || this.saved() || this.uncertain() || this.locating()) return;
  if(!this.valid()){this.error.set('Entrega total: ingresa DNI de 8 dígitos y nombre. Rechazo: ingresa el motivo. Respeta los límites de cada campo.');return;}
  this.error.set(''); this.reviewing.set(true);
 }
 confirm(){
  if(!this.allowed() || !this.reviewing() || !this.valid() || this.busy() || this.saved() || this.uncertain() || this.locating()) return;
  const v=this.form.getRawValue();
  const request:DeliveryRequest={...v,
   dniReceptor:v.tipo==='Total'?v.dniReceptor:'', nombreReceptor:v.tipo==='Total'?v.nombreReceptor.trim():'',
   ...(this.gps()?{ubicacionGps:this.gps()}:{}),
   motivoNoEntrega:v.tipo==='Rechazada'?v.motivoNoEntrega.trim():'', descripcionNoEntrega:v.tipo==='Rechazada'?v.descripcionNoEntrega.trim():''};
  this.busy.set(true); this.error.set('');
  const orderId=this.order().idOrden;
  this.api.confirm(orderId,request).pipe(takeUntilDestroyed(this.destroy),finalize(()=>{if(this.order().idOrden===orderId)this.busy.set(false);})).subscribe({
   next:()=>{if(this.order().idOrden!==orderId)return;this.saved.set(true);this.reviewing.set(false);this.message.set('Resultado registrado. Consultando estado actualizado…');this.refreshRequested.emit();},
   error:e=>{if(this.order().idOrden!==orderId)return;this.uncertain.set(true);this.reviewing.set(false);this.error.set(errorMessage(e));}
  });
 }
}

