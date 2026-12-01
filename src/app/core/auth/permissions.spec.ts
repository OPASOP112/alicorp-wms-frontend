import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { AuthService, ROLES, normalizeRole } from './auth-service';
import { roleGuard } from './auth-guard';
import { PLANNED_NAVIGATION } from '../layout/navigation';
describe('RF-04 matriz de permisos', () => {
 it('normaliza los acentos usados por Spring Security', () => {
   expect(normalizeRole('Encargado de Almacén')).toBe('ENCARGADO_DE_ALMACEN');
 });
 for (const item of PLANNED_NAVIGATION) {
   for (const role of ROLES) {
     it(`${role} en ${item.path}`, () => {
       TestBed.configureTestingModule({providers:[provideRouter([]),{provide:AuthService,useValue:{isActive:()=>true,session:()=>({rol:role})}}]});
       const result=TestBed.runInInjectionContext(()=>roleGuard({data:{roles:item.roles}} as unknown as ActivatedRouteSnapshot,{} as RouterStateSnapshot));
       if(item.roles.includes(role)) expect(result).toBe(true);
       else expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe('/acceso-denegado');
     });
   }
 }
});

