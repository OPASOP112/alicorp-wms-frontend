import {TestBed} from '@angular/core/testing';
import {BarcodeScanner} from './barcode-scanner';
const mocks = vi.hoisted(() => ({decode: vi.fn()}));
vi.mock('@zxing/browser', () => ({BrowserMultiFormatReader: class {decodeFromStream = mocks.decode;}}));
describe('Cámara compartida', () => {
  afterEach(() => {vi.unstubAllGlobals(); vi.restoreAllMocks();});
  function setup() {
    vi.stubGlobal('isSecureContext', true);
    const stop = vi.fn();
    const stream = {getTracks: () => [{stop}]} as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', {configurable:true, value:{getUserMedia, enumerateDevices: vi.fn().mockResolvedValue([])}});
    mocks.decode.mockReset().mockResolvedValue({stop: vi.fn()});
    const fixture = TestBed.createComponent(BarcodeScanner); fixture.detectChanges();
    return {fixture, page:fixture.componentInstance, stop, getUserMedia, stream};
  }
  it('no solicita permiso en un contexto inseguro', async () => {
    const {page,getUserMedia}=setup();vi.stubGlobal('isSecureContext',false);await page.start();
    expect(getUserMedia).not.toHaveBeenCalled();expect(page.error()).toContain('HTTPS');
  });
  it('libera la cámara al destruir el componente', async () => {
    const {page,fixture,stop,getUserMedia}=setup();await page.start();
    expect(getUserMedia).toHaveBeenCalledWith({audio:false,video:{facingMode:{ideal:'environment'}}});
    fixture.destroy();expect(stop).toHaveBeenCalled();
  });
  it('libera un permiso que llega después de cancelar', async () => {
    const {page,getUserMedia,stream,stop}=setup();let resolve!: (s:MediaStream)=>void;
    getUserMedia.mockReturnValue(new Promise<MediaStream>(r=>resolve=r));
    const pending=page.start();await vi.waitFor(()=>expect(getUserMedia).toHaveBeenCalled());
    page.stop();resolve(stream);await pending;
    expect(stop).toHaveBeenCalled();expect(mocks.decode).not.toHaveBeenCalled();
  });
  it('explica permisos denegados sin dejar la cámara activa', async () => {
    const {page,getUserMedia}=setup();getUserMedia.mockRejectedValue(new DOMException('denied','NotAllowedError'));
    await page.start();expect(page.error()).toContain('denegado');expect(page.active()).toBe(false);
  });
});
