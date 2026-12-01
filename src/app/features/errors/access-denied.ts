import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-access-denied',
  imports: [RouterLink],
  template: `<main>
    <h1>Acceso denegado</h1>
    <p>No tienes permiso para acceder a esta página.</p>
    <a routerLink="/inicio">Volver al inicio</a>
  </main>`,
})
export class AccessDenied {}

