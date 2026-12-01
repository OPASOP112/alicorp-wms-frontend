import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { navigationFor } from '../../core/layout/navigation';
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">ALICORP · GESTIÓN DE ALMACENES</p>
    <h1>Tu espacio de trabajo</h1>
    <p>Bienvenido, {{ auth.session()?.username }}. Selecciona una actividad.</p>
    <div class="modules">
      @for (item of items(); track item.path) {
        <a [routerLink]="item.path"
          ><h2>{{ item.label }}</h2>
          <p>{{ item.description }}</p>
          <span>Abrir →</span></a
        >
      } @empty {
        <p>Las actividades de tu perfil todavía están en preparación.</p>
      }
    </div>
  `,
  styles: `
    .eyebrow {
      color: var(--wms-primary);
      font-size: 0.75rem;
      letter-spacing: 0.1em;
    }
    .modules {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: var(--wms-space-4);
      margin-top: var(--wms-space-6);
    }
    .modules a {
      display: flex;
      flex-direction: column;
      gap: var(--wms-space-2);
      height: 100%;
      padding: var(--wms-space-5);
      background: var(--wms-bg-surface);
      border: 1px solid var(--wms-border);
      border-radius: var(--wms-radius-lg);
      color: var(--wms-text-main);
      text-decoration: none;
      box-shadow: var(--wms-shadow-sm);
      transition:
        transform 0.15s ease,
        box-shadow 0.15s ease,
        border-color 0.15s ease;
    }
    .modules a:hover {
      border-color: var(--wms-primary);
      box-shadow: var(--wms-shadow-md);
      transform: translateY(-2px);
    }
    .modules a h2 {
      margin: 0;
      font-size: 1.1rem;
    }
    .modules a p {
      margin: 0;
      color: var(--wms-text-muted);
      font-size: 0.925rem;
    }
    .modules a span {
      margin-top: auto;
      color: var(--wms-primary);
      font-weight: 600;
    }
  `,
})
export class Home {
  readonly auth = inject(AuthService);
  readonly items = computed(() => navigationFor(this.auth.session()?.rol));
}

