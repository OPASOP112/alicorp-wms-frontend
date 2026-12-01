import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Auditoria } from './auditoria';
import { AuditoriaApi, AuditEvent } from './auditoria-api';
const row:AuditEvent={idLog:1,idUsuario:1,accion:'CREAR_ORDEN',entidadAfectada:'orden',idEntidad:1,estadoAnterior:null,estadoNuevo:'Confirmado',fechaHora:'2026-10-31T12:00:00',direccionIp:null,dispositivo:null,observaciones:null};
describe('Auditoría: filtros y errores',()=>{
 function setup(fails=false){const api={listar:vi.fn(()=>fails?throwError(()=>new HttpErrorResponse({status:500})):of([row]))};TestBed.configureTestingModule({providers:[{provide:AuditoriaApi,useValue:api}]});return {page:TestBed.createComponent(Auditoria).componentInstance,api};}
 it('aplicar filtros no oculta un fallo de descarga',()=>{const {page}=setup(true);page.apply();expect(page.loadError()).not.toBe('');});
 it('limpia error de descarga después de reintento exitoso',()=>{const {page,api}=setup(true);api.listar.mockImplementation(()=>of([row]));page.load();expect(page.loadError()).toBe('');expect(page.rows()).toHaveLength(1);});
 it('incluye ambos límites del intervalo',()=>{const {page}=setup();page.form.patchValue({desde:'2026-10-31',hasta:'2026-10-31'});page.apply();expect(page.filtered()).toHaveLength(1);});
 it('no aplica intervalo invertido',()=>{const {page}=setup();page.form.patchValue({desde:'2026-11-01',hasta:'2026-10-31'});page.apply();expect(page.error()).not.toBe('');expect(page.filters().desde).toBe('');});
 it('busca acción sin distinguir mayúsculas y reinicia página',()=>{const {page}=setup();page.page.set(3);page.form.patchValue({search:'crear'});page.apply();expect(page.page()).toBe(0);expect(page.filtered()).toHaveLength(1);});
 it('limita paginación y cierra detalle al navegar',()=>{const {page}=setup();page.selected.set(row);page.move(100);expect(page.page()).toBe(0);expect(page.selected()).toBeNull();});
});

