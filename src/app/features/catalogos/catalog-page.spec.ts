import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, Subject } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { CatalogPage } from './catalog-page';
import { CatalogApi } from './catalog-api';
import { AuthService, Role } from '../../core/auth/auth-service';
import { CatalogKind } from './catalog.models';
describe('Catálogos: altas y permisos',()=>{
 function setup(kind:CatalogKind,role:Role='ADMINISTRADOR') {const response=new Subject<unknown>();const api={page:vi.fn(()=>of({contenido:[],numeroPagina:0,tamanoPagina:15,totalRegistros:0,totalPaginas:1})),list:vi.fn(()=>of([])),create:vi.fn((_kind:unknown,_body:unknown)=>response)};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:kind}}}},{provide:AuthService,useValue:{session:()=>({rol:role})}},{provide:CatalogApi,useValue:api}]});return {page:TestBed.createComponent(CatalogPage).componentInstance,api,response};}
 it('ventas no puede abrir ni enviar alta de productos',()=>{const {page,api}=setup('productos','REPRESENTANTE_DE_VENTAS');page.openForm();page.submit();expect(page.editing()).toBe(false);expect(api.create).not.toHaveBeenCalled();});
 it('despacho sólo consulta camiones',()=>{const {page,api}=setup('camiones','OPERARIO_DE_DESPACHO');page.openForm();page.submit();expect(api.create).not.toHaveBeenCalled();});
 it('rechaza cliente con datos obligatorios vacíos',()=>{const {page,api}=setup('clientes');page.openForm();page.form.controls['nombre'].setValue('  ');page.submit();expect(api.create).not.toHaveBeenCalled();});
 it('valida formato de documentos',()=>{const {page}=setup('clientes');page.form.controls['ruc'].setValue('123');page.form.controls['dni'].setValue('abc');expect(page.form.controls['ruc'].invalid).toBe(true);expect(page.form.controls['dni'].invalid).toBe(true);});
 it('rechaza stock fraccionario y precio negativo',()=>{const {page}=setup('productos');page.form.controls['stockDisponible'].setValue(1.5);page.form.controls['precio'].setValue(-1);expect(page.form.controls['stockDisponible'].invalid).toBe(true);expect(page.form.controls['precio'].invalid).toBe(true);});
 it('rechaza conductor ajeno a la lista',()=>{const {page,api}=setup('camiones');page.openForm();page.form.patchValue({placa:'ABC-123',idConductor:999});page.submit();expect(api.create).not.toHaveBeenCalled();expect(page.formError()).toContain('conductor');});
 it('permite camión sin conductor y bloquea doble envío',()=>{const {page,api}=setup('camiones');page.openForm();page.form.patchValue({placa:'ABC-123'});page.submit();page.submit();expect(api.create).toHaveBeenCalledTimes(1);expect(api.create.mock.calls[0][1]).toMatchObject({placa:'ABC-123',idConductor:null});});
 it('conserva datos y permite reintentar tras conflicto',()=>{const {page,response}=setup('camiones');page.openForm();page.form.patchValue({placa:'ABC-123'});page.submit();response.error(new HttpErrorResponse({status:409}));expect(page.saving()).toBe(false);expect(page.editing()).toBe(true);expect(page.form.controls['placa'].value).toBe('ABC-123');});
 it('no reinicia el formulario mientras se guarda',()=>{const {page}=setup('camiones');page.openForm();page.form.patchValue({placa:'ABC-123'});page.submit();page.openForm();expect(page.form.controls['placa'].value).toBe('ABC-123');});
 it('limpia el formulario y confirma éxito al recibir respuesta',()=>{const {page,response}=setup('camiones');page.openForm();page.form.patchValue({placa:'ABC-123'});page.submit();response.next({});response.complete();expect(page.editing()).toBe(false);expect(page.notice()).toContain('correctamente');});
 it('encargado sólo ofrece roles operativos',()=>{const {page}=setup('usuarios','ENCARGADO_DE_ALMACEN');expect(page.roles()).not.toContain('ADMINISTRADOR');expect(page.roles()).not.toContain('ENCARGADO_DE_ALMACEN');expect(page.roles()).toContain('CHOFER_DE_REPARTO');});
 it('administrador ofrece roles privilegiados',()=>{const {page}=setup('usuarios');expect(page.roles()).toContain('ADMINISTRADOR');expect(page.roles()).toContain('ENCARGADO_DE_ALMACEN');});});


