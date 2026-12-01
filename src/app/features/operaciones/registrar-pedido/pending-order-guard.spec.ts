import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';
import { pendingOrderGuard } from './pending-order-guard';
describe('Pedido sin guardar: navegación',()=>{
 afterEach(()=>vi.restoreAllMocks());
 function run(active:boolean,busy:boolean,dirty:boolean){TestBed.configureTestingModule({providers:[{provide:AuthService,useValue:{isActive:()=>active}}]});return TestBed.runInInjectionContext(()=>pendingOrderGuard({busy:()=>busy,hasUnsavedChanges:()=>dirty},{} as ActivatedRouteSnapshot,{} as RouterStateSnapshot,{} as RouterStateSnapshot));}
 it('permite salir si no hay cambios',()=>{const confirm=vi.spyOn(window,'confirm');expect(run(true,false,false)).toBe(true);expect(confirm).not.toHaveBeenCalled();});
 it('conserva formulario cuando se cancela salida',()=>{vi.spyOn(window,'confirm').mockReturnValue(false);expect(run(true,false,true)).toBe(false);});
 it('permite descartar con confirmación',()=>{vi.spyOn(window,'confirm').mockReturnValue(true);expect(run(true,false,true)).toBe(true);});
 it('bloquea navegación mientras se envía',()=>{const confirm=vi.spyOn(window,'confirm');expect(run(true,true,true)).toBe(false);expect(confirm).not.toHaveBeenCalled();});
 it('no bloquea expiración o cierre de sesión',()=>{const confirm=vi.spyOn(window,'confirm');expect(run(false,true,true)).toBe(true);expect(confirm).not.toHaveBeenCalled();});
});

