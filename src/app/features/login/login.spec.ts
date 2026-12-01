import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { LoginComponent } from './login';

describe('CU-001 Login', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginComponent);
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });
  afterEach(() => http.verify());
  it('muestra campos accesibles y rechaza formulario vacío sin llamar a API', async () => {
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Alicorp WMS');
    expect(fixture.nativeElement.querySelector('#username').getAttribute('aria-invalid')).toBe(
      'true',
    );
    http.expectNone('/api/auth/login');
  });
  it('evita doble envío y navega después de autenticar', async () => {
    fixture.componentInstance.form.setValue({ username: 'tester', password: 'test-only' });
    fixture.componentInstance.submit();
    fixture.componentInstance.submit();
    const req = http.expectOne('/api/auth/login');
    req.flush({ token: 'opaque-test-token', username: 'tester', rol: 'ADMINISTRADOR' });
    await fixture.whenStable();
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/inicio');
    expect(fixture.componentInstance.form.controls.password.value).toBe('');
  });
  it('informa bloqueo 423 y permite reintentar', async () => {
    fixture.componentInstance.form.setValue({ username: 'tester', password: 'test-only' });
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush({}, { status: 423, statusText: 'Locked' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'temporalmente bloqueada',
    );
    expect(fixture.componentInstance.busy()).toBe(false);
  });
});

