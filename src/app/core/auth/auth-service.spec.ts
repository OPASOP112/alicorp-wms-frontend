import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth-service';
import { authInterceptor } from '../http/auth-interceptor';

describe('CU-001 sesión y contrato HTTP', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  const response = {
    token: 'opaque-test-token',
    username: 'tester',
    rol: 'Representante de Ventas',
  };
  function login() {
    auth.login('tester', 'test-only').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.body).toEqual({ username: 'tester', password: 'test-only' });
    req.flush(response);
  }
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  it('normaliza un rol conocido y adjunta Bearer sólo a API protegida', () => {
    login();
    expect(auth.session()?.rol).toBe('REPRESENTANTE_DE_VENTAS');
    const client = TestBed.inject(HttpClient);
    client.get('/api/ordenes').subscribe();
    const req = http.expectOne('/api/ordenes');
    expect(req.request.headers.get('Authorization')).toBe('Bearer opaque-test-token');
    req.flush([]);
    client.get('https://example.test/api/ordenes').subscribe();
    const external = http.expectOne('https://example.test/api/ordenes');
    expect(external.request.headers.has('Authorization')).toBe(false);
    external.flush([]);
  });
  it('rechaza respuestas incompletas o roles desconocidos', () => {
    let failure: unknown;
    auth.login('tester', 'test-only').subscribe({ error: (e) => (failure = e) });
    http.expectOne('/api/auth/login').flush({ ...response, rol: 'UNKNOWN' });
    expect(failure).toBeInstanceOf(Error);
    expect(auth.session()).toBeNull();
  });
  it('conserva el error 423 sin crear sesión', () => {
    let status = 0;
    auth.login('tester', 'test-only').subscribe({ error: (e) => (status = e.status) });
    http.expectOne('/api/auth/login').flush({}, { status: 423, statusText: 'Locked' });
    expect(status).toBe(423);
    expect(auth.session()).toBeNull();
  });
  it('limpia la sesión local aunque falle logout y comunica revocación pendiente', () => {
    login();
    auth.logout().subscribe({ error: () => {} });
    http.expectOne('/api/auth/logout').flush({}, { status: 500, statusText: 'Server error' });
    expect(auth.session()).toBeNull();
    expect(auth.notice()).toContain('No se pudo confirmar');
  });
  it('cierra sesión ante un 401 protegido', () => {
    login();
    TestBed.inject(HttpClient)
      .get('/api/ordenes')
      .subscribe({ error: () => {} });
    http.expectOne('/api/ordenes').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.session()).toBeNull();
  });
  it('aplica una hora de inactividad sin extenderla al recibir nueva actividad tardía', () => {
    login();
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 3600001);
    document.dispatchEvent(new Event('keydown'));
    expect(auth.session()).toBeNull();
  });
  it('rechaza token vencido', () => {
    let failure: unknown;
    auth.login('tester', 'test-only').subscribe({ error: (e) => (failure = e) });
    const payload = btoa(JSON.stringify({ exp: 1 }));
    http
      .expectOne('/api/auth/login')
      .flush({ ...response, token: 'header.' + payload + '.signature' });
    expect(failure).toBeInstanceOf(Error);
    expect(auth.session()).toBeNull();
  });
});

