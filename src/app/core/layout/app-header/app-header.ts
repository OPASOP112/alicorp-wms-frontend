import { Component, inject, input, output } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly document = inject(DOCUMENT);
  readonly username = input.required<string>();
  readonly roleLabel = input.required<string>();
  readonly busy = input(false);
  readonly logoutOpen = input(false);

  readonly logoutToggled = output<void>();
  readonly logoutConfirmed = output<void>();
  readonly logoutCancelled = output<void>();

  skipToContent(event: Event): void {
    event.preventDefault();
    this.document.getElementById('contenido')?.focus();
  }
}

