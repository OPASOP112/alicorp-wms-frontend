import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Productividad } from './productividad';
import { ReportesApi } from './reportes-api';
import { CatalogApi } from '../catalogos/catalog-api';
describe('Productividad: consultas explícitas',()=>{
 function setup(){const response=new Subject<never[]>();const api={consultar:vi.fn(()=>response)};const catalog={list:vi.fn(()=>of([{idUsuario:1,estado:true,rol:'OPERARIO_DE_PICKING'},{idUsuario:2,estado:false,rol:'OPERARIO_DE_PICKING'},{idUsuario:3,estado:true,rol:'ADMINISTRADOR'}]))};TestBed.configureTestingModule({providers:[{provide:ReportesApi,useValue:api},{provide:CatalogApi,useValue:catalog}]});return {page:TestBed.createComponent(Productividad).componentInstance,api,catalog,response};}
 it('no genera reportes al abrir',()=>{const {api}=setup();expect(api.consultar).not.toHaveBeenCalled();});
 it('ofrece únicamente operarios activos',()=>{const {page}=setup();expect(page.operators().map(o=>o.idUsuario)).toEqual([1]);});
 it('rechaza operario fuera del catálogo',()=>{const {page,api}=setup();page.form.controls.idOperario.setValue(99);page.consultar();expect(api.consultar).not.toHaveBeenCalled();});
 it('rechaza fechas invertidas',()=>{const {page,api}=setup();page.form.patchValue({fechaInicio:'2026-10-31',fechaFin:'2026-10-01'});page.consultar();expect(api.consultar).not.toHaveBeenCalled();});
 it('evita consultas duplicadas mientras responde',()=>{const {page,api}=setup();page.consultar();page.consultar();expect(api.consultar).toHaveBeenCalledTimes(1);});
 it('libera controles al fallar sin afirmar consulta exitosa',()=>{const {page,response}=setup();page.consultar();response.error(new HttpErrorResponse({status:500}));expect(page.busy()).toBe(false);expect(page.consulted()).toBe(false);});
 it('permite recargar operarios tras fallo',()=>{const {page,catalog}=setup();catalog.list.mockImplementationOnce(()=>throwError(()=>new HttpErrorResponse({status:500})));page.loadOperators();expect(page.operatorError()).not.toBe('');expect(page.operators()).toEqual([]);page.loadOperators();expect(page.operatorError()).toBe('');expect(page.operators()).toHaveLength(1);});
});

