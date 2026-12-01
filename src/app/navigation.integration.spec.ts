import { signal } from '@angular/core';
import { HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from './app.routes';
import { AuthService, Role, ROLES } from './core/auth/auth-service';
import { NAVIGATION } from './core/layout/navigation';

describe('Navegación integrada por rol', () => {
  let role: Role;
  beforeEach(() => {
    role = 'ADMINISTRADOR';
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([() => of(new HttpResponse({ body: [] }))])),
        {
          provide: AuthService,
          useValue: {
            isActive: () => true,
            session: () => ({ username: 'Prueba', rol: role }),
            notice: signal(''),
          },
        },
      ],
    });
  });
  for (const item of NAVIGATION) {
    it(`renderiza ${item.path} dentro del área autenticada`, async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(item.path);
      expect(TestBed.inject(Router).url).toBe(item.path);
      expect(harness.routeNativeElement?.querySelector('main h1')).toBeTruthy();
      expect(harness.routeNativeElement?.textContent).not.toContain('works!');
    });
    const denied = ROLES.find((r) => !item.roles.includes(r));
    if (denied)
      it(`deniega acceso directo de ${denied} a ${item.path}`, async () => {
        role = denied;
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl(item.path);
        expect(TestBed.inject(Router).url).toBe('/acceso-denegado');
      });
  }
  it('muestra tabla y formulario de clientes', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/ventas/clientes');
    const root = harness.routeNativeElement!;
    expect(root.querySelector('caption')?.textContent).toContain('Clientes');
    const button = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Registrar cliente'),
    );
    expect(button).toBeTruthy();
    button!.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('input#field-ruc')).toBeTruthy();
    expect(root.querySelector('form')).toBeTruthy();
  });
  it('ventas consulta productos sin acción de alta', async () => {
    role = 'REPRESENTANTE_DE_VENTAS';
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/almacen/productos');
    expect(harness.routeNativeElement?.textContent).not.toContain('Registrar producto');
  });
});

