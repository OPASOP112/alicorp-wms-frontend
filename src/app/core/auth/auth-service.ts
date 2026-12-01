import type {AuthRequestDTO, AuthResponseDTO} from './api.models';
import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, fromEvent, merge, tap, throwError } from 'rxjs';

export const ROLES = [
  'ADMINISTRADOR',
  'REPRESENTANTE_DE_VENTAS',
  'ENCARGADO_DE_ALMACEN',
  'OPERARIO_DE_PICKING',
  'OPERARIO_DE_CONSOLIDACION',
  'OPERARIO_DE_DESPACHO',
  'CHOFER_DE_REPARTO',
] as const;
export type Role = (typeof ROLES)[number];
export interface Session {
  token: string;
  username: string;
  rol: Role;
}
export function normalizeRole(value: string): Role | null {
  const role = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase().replace(/\s+/g, '_');
  return ROLES.find((candidate) => candidate === role) ?? null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly current = signal<Session | null>(null);
  readonly session = this.current.asReadonly();
  readonly notice = signal('');
  readonly authenticated = computed(() => this.current() !== null);
  private lastActivity = Date.now();
  private expiresAt: number | null = null;

  constructor() {
    // CU-001 / RNF-8. Tokens remain in memory; reload requires a new login.
    const activity = merge(
      ...['pointerdown', 'keydown', 'touchstart', 'scroll'].map((event) =>
        fromEvent(document, event),
      ),
    ).subscribe(() => {
      if (this.isActive()) this.lastActivity = Date.now();
    });
    const timer = setInterval(() => this.isActive(), 1000);
    inject(DestroyRef).onDestroy(() => {
      activity.unsubscribe();
      clearInterval(timer);
    });
  }

  login(username: string, password: string): Observable<AuthResponseDTO> {
    return this.http.post<AuthResponseDTO>('/api/auth/login', { username, password } satisfies AuthRequestDTO).pipe(
      tap((response) => {
        if (!response || typeof response !== 'object')
          throw new Error('Respuesta de autenticación inválida.');
        const data = response;
        const role = typeof data['rol'] === 'string' ? normalizeRole(data['rol']) : null;
        if (
          typeof data['token'] !== 'string' ||
          !data['token'] ||
          typeof data['username'] !== 'string' ||
          !role
        )
          throw new Error('La respuesta no contiene una sesión con rol reconocido.');
        const expiry = this.readExpiry(data['token']);
        if (expiry !== null && expiry <= Date.now())
          throw new Error('El servidor devolvió una sesión vencida.');
        this.expiresAt = expiry;
        this.lastActivity = Date.now();
        this.notice.set('');
        this.current.set({ token: data['token'], username: data['username'], rol: role });
      }),
    );
  }

  isActive(): boolean {
    if (!this.current()) return false;
    if (
      (this.expiresAt !== null && Date.now() >= this.expiresAt) ||
      Date.now() - this.lastActivity >= 3600000
    ) {
      this.endSession('La sesión terminó. Vuelve a iniciar sesión.');
      return false;
    }
    return true;
  }

  logout(): Observable<string> {
    return this.http.post('/api/auth/logout', {}, { responseType: 'text' }).pipe(
      tap(() => this.notice.set('Sesión cerrada.')),
      catchError((error) => {
        this.notice.set(
          'La sesión se cerró en este navegador. No se pudo confirmar la revocación en el servidor.',
        );
        return throwError(() => error);
      }),
      finalize(() => this.endSession(this.notice())),
    );
  }

  endSession(message: string): void {
    this.current.set(null);
    this.expiresAt = null;
    this.notice.set(message);
    void this.router.navigateByUrl('/login');
  }

  private readExpiry(token: string): number | null {
    try {
      const segment = token.split('.')[1];
      if (!segment) return null;
      const payload = JSON.parse(atob(segment.replace(/-/g, '+').replace(/_/g, '/'))) as {
        exp?: unknown;
      };
      return typeof payload.exp === 'number' && Number.isFinite(payload.exp)
        ? payload.exp * 1000
        : null;
    } catch {
      return null;
    }
  }
}


