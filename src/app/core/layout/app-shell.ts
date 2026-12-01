import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth-service';
import { AppHeader } from './app-header/app-header';
import {Avisos} from '../notificaciones/avisos';
import { SideNavigation } from './side-navigation/side-navigation';
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet,AppHeader,SideNavigation,Avisos],
  template: `@if (auth.session(); as session) {
  <app-header
    [username]="session.username"
    [roleLabel]="session.rol.replaceAll('_', ' ')"
    [busy]="busy()"
    [logoutOpen]="confirming()"
    (logoutToggled)="confirming.update(open => !open)"
    (logoutCancelled)="confirming.set(false)"
    (logoutConfirmed)="logout()"
  />
}
    <div class="workspace">
  <app-side-navigation />

  <main id="contenido" tabindex="-1">
    <app-avisos />
    <router-outlet />
  </main>
</div>`,
  styles: `
    .workspace {
      display: grid;
      grid-template-columns: var(--wms-sidebar-width) minmax(0, 1fr);
      align-items: stretch;
      min-height: calc(100vh - var(--wms-header-height));
      background: var(--wms-bg-main);
    }

    .workspace main {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      max-width: 96rem;
      margin: 0 auto;
      padding: var(--wms-space-6) clamp(1rem, 2.5vw, 2.5rem) var(--wms-space-8);
    }

    @media (max-width: 900px) {
      .workspace {
        grid-template-columns: 1fr;
      }

      .workspace main {
        padding: var(--wms-space-4);
      }
    }
  `,
})
export class AppShell {
  readonly auth = inject(AuthService);
  readonly confirming = signal(false);
  readonly busy = signal(false);
  logout(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.auth
      .logout()
      .subscribe({ error: () => this.busy.set(false), complete: () => this.busy.set(false) });
  }
}


