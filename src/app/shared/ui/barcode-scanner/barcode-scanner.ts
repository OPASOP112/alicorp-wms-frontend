import {Component, ElementRef, OnDestroy, input, output, signal, viewChild} from '@angular/core';
import type {IScannerControls} from '@zxing/browser';

@Component({
  selector: 'app-barcode-scanner',
  templateUrl: './barcode-scanner.html',
  styleUrl: './barcode-scanner.scss',
  host: {'(document:visibilitychange)': 'visibilityChanged()', '(window:pagehide)': 'stop()'},
})
export class BarcodeScanner implements OnDestroy {
  readonly notice = input('Esta lectura todavía no registra cantidades ni confirma productos o cargas. La validación del escaneo en el almacén está pendiente.');
  readonly scanned = output<string>();
  readonly active = signal(false);
  readonly starting = signal(false);
  readonly code = signal('');
  readonly error = signal('');
  readonly cameras = signal<MediaDeviceInfo[]>([]);
  readonly selectedCamera = signal('');
  readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('preview');
  private controls?: IScannerControls;
  private stream?: MediaStream;
  private generation = 0;

  async start(): Promise<void> {
    if (this.starting() || this.active()) return;
    this.error.set(''); this.code.set('');
    if (!window.isSecureContext) { this.error.set('Abre el sistema mediante HTTPS para utilizar la cámara.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { this.error.set('Este navegador no permite acceder a la cámara. Prueba un navegador actualizado.'); return; }
    const generation = ++this.generation;
    this.starting.set(true);
    try {
      const {BrowserMultiFormatReader} = await import('@zxing/browser');
      if (generation !== this.generation) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio: false, video: this.selectedCamera()
        ? {deviceId: {exact: this.selectedCamera()}} : {facingMode: {ideal: 'environment'}}});
      if (generation !== this.generation) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream;
      this.active.set(true);
      navigator.mediaDevices.enumerateDevices().then(devices => {
        if (generation === this.generation) this.cameras.set(devices.filter(d => d.kind === 'videoinput'));
      }).catch(() => { /* Reading still works if the device list is unavailable. */ });
      const controls = await new BrowserMultiFormatReader().decodeFromStream(stream, this.video().nativeElement,
        (result, _error, controls) => {
          if (generation !== this.generation || !result) return;
          const code = result.getText().trim();
          if (!code) return;
          controls.stop(); this.stop(); this.code.set(code); this.scanned.emit(code);
        });
      if (generation !== this.generation) controls.stop(); else this.controls = controls;
    } catch (error) {
      if (generation !== this.generation) return;
      this.stop();
      const name = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';
      this.error.set(name === 'NotAllowedError' ? 'Permiso de cámara denegado. Revisa los permisos del sitio y vuelve a intentar.'
        : name === 'NotFoundError' ? 'No se encontró una cámara disponible.'
        : name === 'NotReadableError' ? 'La cámara está ocupada o no puede abrirse. Cierra otras aplicaciones que la utilicen.'
        : 'No se pudo iniciar la lectura. Selecciona otra cámara o vuelve a intentar.');
    } finally { if (generation === this.generation) this.starting.set(false); }
  }
  stop(): void {
    ++this.generation;
    this.controls?.stop(); this.controls = undefined;
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = undefined;
    this.active.set(false); this.starting.set(false);
  }
  changeCamera(id: string): void { this.stop(); this.selectedCamera.set(id); }
  visibilityChanged(): void { if (document.hidden) this.stop(); }
  ngOnDestroy(): void { this.stop(); }
}
