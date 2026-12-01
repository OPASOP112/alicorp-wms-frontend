import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of,throwError} from 'rxjs';
import {Avisos} from './avisos';
import {AvisosApi} from './avisos-api';
import {AuthService} from '../auth/auth-service';
describe('Avisos de trabajo',()=>{
 const row={clave:'picking',mensaje:'Tareas pendientes',ruta:'/picking/tareas',cantidad:2};
 function setup(){const session=signal<object|null>({username:'prueba'});const api={pending:vi.fn(()=>of([row]))};TestBed.configureTestingModule({providers:[provideRouter([]),{provide:AuthService,useValue:{session}},{provide:AvisosApi,useValue:api}]});const fixture=TestBed.createComponent(Avisos);fixture.detectChanges();return {fixture,api,session,page:fixture.componentInstance};}
 it('consulta y muestra el trabajo real al actualizar',()=>{const {page,api,fixture}=setup();page.update();fixture.detectChanges();expect(api.pending).toHaveBeenCalled();expect(page.rows()).toEqual([row]);page.expanded.set(true);fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Tareas pendientes');});
 it('conserva los datos con aviso de error y permite recuperarse',()=>{const {page,api}=setup();page.update();api.pending.mockReturnValueOnce(throwError(()=>new Error('offline')));page.update();expect(page.failed()).toBe(true);expect(page.rows()).toEqual([row]);page.update();expect(page.failed()).toBe(false);});
 it('limpia los datos de la sesión anterior',()=>{const {page,session,fixture}=setup();page.update();session.set(null);fixture.detectChanges();expect(page.rows()).toEqual([]);});
});
