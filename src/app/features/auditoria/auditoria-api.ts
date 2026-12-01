import type {LogAuditoriaResponseDTO} from './api.models';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
export type AuditEvent = LogAuditoriaResponseDTO;
@Injectable({ providedIn: 'root' })
export class AuditoriaApi {
  private readonly http = inject(HttpClient);
  listar() { return this.http.get<AuditEvent[]>('/api/auditoria'); }
}


