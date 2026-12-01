import {HttpClient} from '@angular/common/http';
import {inject,Injectable} from '@angular/core';
import {NotificacionResponseDTO} from './api.models';
@Injectable({providedIn:'root'})
export class AvisosApi {
 private readonly http=inject(HttpClient);
 pending(){return this.http.get<NotificacionResponseDTO[]>('/api/notificaciones');}
}
