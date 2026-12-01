import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `<main>
    <h1>Página no encontrada</h1>
    <p>Comprueba la dirección e inténtalo nuevamente.</p>
    <a routerLink="/inicio">Volver al inicio</a>
  </main>`,
})
export class NotFound {}

