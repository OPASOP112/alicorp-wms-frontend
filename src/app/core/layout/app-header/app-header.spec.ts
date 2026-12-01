import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppHeader } from './app-header';

describe('AppHeader', () => {
  let fixture: ComponentFixture<AppHeader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppHeader],
    }).compileComponents();

    fixture = TestBed.createComponent(AppHeader);

    fixture.componentRef.setInput('username', 'usuario.prueba');
    fixture.componentRef.setInput('roleLabel', 'ENCARGADO DE ALMACEN');

    await fixture.whenStable();
  });

  it('muestra el usuario y el rol recibidos', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.username')?.textContent).toContain('usuario.prueba');

    expect(element.querySelector('.role')?.textContent).toContain('ENCARGADO DE ALMACEN');
  });

  it('abre la confirmación contextual al pulsar el botón de cierre', () => {
    const onToggle = vi.fn();

    fixture.componentInstance.logoutToggled.subscribe(onToggle);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    button.click();

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('presenta acciones para confirmar o cancelar el cierre', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    fixture.componentRef.setInput('logoutOpen', true);
    fixture.componentInstance.logoutConfirmed.subscribe(onConfirm);
    fixture.componentInstance.logoutCancelled.subscribe(onCancel);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('#logout-menu')).not.toBeNull();
    expect(element.querySelector('button[aria-expanded="true"]')).not.toBeNull();
    (element.querySelector('.logout-menu button:not(.secondary)') as HTMLButtonElement).click();
    (element.querySelector('.logout-menu button.secondary') as HTMLButtonElement).click();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('permite cerrar la confirmación con Escape', async () => {
    const onCancel = vi.fn();
    fixture.componentRef.setInput('logoutOpen', true);
    fixture.componentInstance.logoutCancelled.subscribe(onCancel);
    await fixture.whenStable();

    fixture.nativeElement
      .querySelector('.session-actions')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('deshabilita el botón mientras se procesa el cierre', async () => {
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Cerrando sesión');
  });
  it('enfoca el contenido sin navegar al fragmento resuelto desde la raíz', async () => {
    const main = document.createElement('main');
    main.id = 'contenido';
    main.tabIndex = -1;
    document.body.append(main);
    const originalUrl = window.location.href;
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.skip-link');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    try {
      link.focus();
      const defaultAllowed = link.dispatchEvent(click);
      await fixture.whenStable();
      expect(defaultAllowed).toBe(false);
      expect(click.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(main);
      expect(window.location.href).toBe(originalUrl);
    } finally {
      main.remove();
    }
  });
});

