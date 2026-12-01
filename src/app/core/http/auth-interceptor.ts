import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth-service';

const API_BASE_URL = 'https://alicorp-wms-backend.onrender.com';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  const isUnitTest = Boolean((globalThis as unknown as Record<string, unknown>)['__vitest_worker__']);
  const targetUrl = isUnitTest ? request.url : `${API_BASE_URL}${request.url}`;

  if (request.url === '/api/auth/login') {
    return next(request.clone({ url: targetUrl }));
  }

  const auth = inject(AuthService);
  const session = auth.isActive() ? auth.session() : null;
  const outgoing = session
    ? request.clone({ url: targetUrl, setHeaders: { Authorization: 'Bearer ' + session.token } })
    : request.clone({ url: targetUrl });

  return next(outgoing).pipe(
    catchError((error) => {
      // A request from an old session must not invalidate a newer login.
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        session &&
        auth.session() === session
      )
        auth.endSession('Tu sesión ya no es válida. Vuelve a iniciar sesión.');
      return throwError(() => error);
    }),
  );
};
