import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {CatalogApi} from '../../../catalogos/catalog-api';
import type {CamionResponseDTO} from '../../../catalogos/api.models';
import type {CargaBultoResponseDTO} from '../api.models';
import {DespachoApi} from '../despacho-api';
import {VerificarCarga} from './verificar-carga';

const truck = {idCamion: 3, placa: 'ABC-123', estado: 'Disponible'} as CamionResponseDTO;
const packageRow: CargaBultoResponseDTO = {
  idBulto: 2,
  idOrden: 1,
  numeroOrden: 'ORD-1',
  codigoBulto: 'BULK-ORD-0000000001',
  idCamion: 3,
  cargado: false,
  fechaCarga: null,
};

describe('Confirmación manual de carga', () => {
  it('envía el código del bulto seleccionado al endpoint existente', () => {
    const api = {
      loadManifest: vi.fn(() => of([packageRow])),
      loadPackage: vi.fn(() => of({...packageRow, cargado: true, fechaCarga: '2026-11-24T10:00:00'})),
    };
    TestBed.configureTestingModule({
      providers: [
        {provide: CatalogApi, useValue: {list: vi.fn(() => of([truck]))}},
        {provide: DespachoApi, useValue: api},
      ],
    });
    const fixture = TestBed.createComponent(VerificarCarga);
    const page = fixture.componentInstance;
    page.form.controls.idCamion.setValue(3);
    page.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-barcode-scanner')).toBeNull();
    expect(page.selectedPackageId()).toBe(packageRow.idBulto);

    page.confirmLoad();

    expect(api.loadPackage).toHaveBeenCalledWith(3, {codigoBulto: packageRow.codigoBulto});
    expect(page.rows()[0].cargado).toBe(true);
    expect(page.message()).toContain(packageRow.codigoBulto);
  });
});
