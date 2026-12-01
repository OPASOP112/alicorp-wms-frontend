import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { AuthService } from './auth-service';
import { authGuard, roleGuard } from './auth-guard';
describe('RF-04 navegación por sesión y rol', () => {
  const auth = { isActive: vi.fn(), session: vi.fn() };
  beforeEach(() => {
    auth.isActive.mockReturnValue(false);
    auth.session.mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });
  it('redirige al login sin sesión', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe(
      '/login',
    );
  });
  it('deniega un rol que no pertenece a la ruta', () => {
    auth.isActive.mockReturnValue(true);
    auth.session.mockReturnValue({ rol: 'OPERARIO_DE_PICKING' });
    const result = TestBed.runInInjectionContext(() =>
      roleGuard(
        { data: { roles: ['ENCARGADO_DE_ALMACEN'] } } as unknown as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe(
      '/acceso-denegado',
    );
  });
});

