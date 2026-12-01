import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of,Subject} from 'rxjs';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
describe('Paginación de catálogos del servidor',()=>{
 function setup(){const api={page:vi.fn(()=>of({contenido:[],numeroPagina:0,tamanoPagina:15,totalRegistros:32,totalPaginas:3})),list:()=>of([])};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'clientes'}}}},{provide:AuthService,useValue:{session:()=>({rol:'ADMINISTRADOR'})}},{provide:CatalogApi,useValue:api}]});const fixture=TestBed.createComponent(CatalogPage);return {fixture,page:fixture.componentInstance,api};}
 it('usa el total del servidor y consulta la siguiente página sin descargar todo',()=>{const{page,api}=setup();expect(page.total()).toBe(32);page.goToPage(2);expect(api.page).toHaveBeenLastCalledWith('clientes',1,'',15);expect(page.pages()).toBe(3);});
 it('agrupa pulsaciones al buscar y vuelve a la primera página',()=>{vi.useFakeTimers();try{const{page,api}=setup();page.goToPage(2);api.page.mockClear();page.filter('PR');page.filter('PRUEBA');vi.advanceTimersByTime(299);expect(api.page).not.toHaveBeenCalled();vi.advanceTimersByTime(1);expect(api.page).toHaveBeenCalledTimes(1);expect(api.page).toHaveBeenLastCalledWith('clientes',0,'PRUEBA',15);}finally{vi.useRealTimers();}});
 it('descarta una respuesta antigua cuando se solicita otra búsqueda',()=>{const{page,api}=setup();const old=new Subject<{contenido:never[];numeroPagina:number;tamanoPagina:number;totalRegistros:number;totalPaginas:number}>();api.page.mockReturnValueOnce(old);page.load();page.load();old.next({contenido:[],numeroPagina:0,tamanoPagina:15,totalRegistros:999,totalPaginas:99});expect(page.total()).toBe(32);});
});
