import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { Subject, of } from 'rxjs';
import { authInterceptor } from './auth-interceptor';
import { AuthService } from '../auth/auth-service';
describe('Interceptor: alcance del token y sesión',()=>{
 function setup(){const initial={token:'token-ficticio',username:'test',rol:'ADMINISTRADOR'};let current=initial;const auth={isActive:()=>true,session:()=>current,endSession:vi.fn()};TestBed.configureTestingModule({providers:[{provide:AuthService,useValue:auth}]});return {auth,replace:()=>{current={...initial,token:'nuevo-ficticio'};}};}
 for(const url of ['https://example.invalid/api/ordenes','/assets/logo.svg','/api/auth/login'])it('no agrega token en '+url,()=>{setup();const next=vi.fn((_request:HttpRequest<unknown>)=>of(new HttpResponse()));TestBed.runInInjectionContext(()=>authInterceptor(new HttpRequest('GET',url),next)).subscribe();expect(next.mock.calls[0][0].headers.has('Authorization')).toBe(false);});
 it('agrega token en API propia',()=>{setup();const next=vi.fn((_request:HttpRequest<unknown>)=>of(new HttpResponse()));TestBed.runInInjectionContext(()=>authInterceptor(new HttpRequest('GET','/api/ordenes'),next)).subscribe();expect(next.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer token-ficticio');});
 it('401 vigente termina sesión',()=>{const {auth}=setup();const response=new Subject<HttpResponse<unknown>>();TestBed.runInInjectionContext(()=>authInterceptor(new HttpRequest('GET','/api/ordenes'),()=>response)).subscribe({error:()=>{}});response.error(new HttpErrorResponse({status:401}));expect(auth.endSession).toHaveBeenCalledTimes(1);});
 it('401 antiguo no termina sesión nueva',()=>{const {auth,replace}=setup();const response=new Subject<HttpResponse<unknown>>();TestBed.runInInjectionContext(()=>authInterceptor(new HttpRequest('GET','/api/ordenes'),()=>response)).subscribe({error:()=>{}});replace();response.error(new HttpErrorResponse({status:401}));expect(auth.endSession).not.toHaveBeenCalled();});
 it('403 conserva sesión',()=>{const {auth}=setup();const response=new Subject<HttpResponse<unknown>>();TestBed.runInInjectionContext(()=>authInterceptor(new HttpRequest('GET','/api/usuarios'),()=>response)).subscribe({error:()=>{}});response.error(new HttpErrorResponse({status:403}));expect(auth.endSession).not.toHaveBeenCalled();});
});


