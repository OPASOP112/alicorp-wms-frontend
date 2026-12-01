import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth/auth-service';
import { NavigationItem, navigationFor } from '../navigation';

export interface NavigationGroup {
  title: string;
  items: readonly NavigationItem[];
}

@Component({
  selector: 'app-side-navigation',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './side-navigation.html',
  styleUrl: './side-navigation.scss',
})
export class SideNavigation {
  private readonly auth = inject(AuthService);
  readonly expanded = signal(false);
  readonly items = computed(() => navigationFor(this.auth.session()?.rol));

  /** Agrupa los elementos visibles por sección, conservando el orden del flujo. */
  readonly groups = computed<NavigationGroup[]>(() => {
    const map = new Map<string, NavigationItem[]>();
    for (const item of this.items()) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries()).map(([title, items]) => ({ title, items }));
  });
}
