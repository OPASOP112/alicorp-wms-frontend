import {TestBed} from '@angular/core/testing';
import {provideRouter,Router} from '@angular/router';
import {SideNavigation} from './side-navigation';
import {AuthService} from '../../auth/auth-service';
describe('Menú móvil por rol',()=>{
 function setup(){TestBed.configureTestingModule({providers:[provideRouter([]),{provide:AuthService,useValue:{session:()=>({rol:'CHOFER_DE_REPARTO'})}}]});vi.spyOn(TestBed.inject(Router),'navigateByUrl').mockResolvedValue(true);const fixture=TestBed.createComponent(SideNavigation);fixture.detectChanges();return fixture;}
 it('expone un control accesible para abrir y cerrar el menú',()=>{const f=setup();const button=f.nativeElement.querySelector('button');expect(button.getAttribute('aria-expanded')).toBe('false');button.click();f.detectChanges();expect(button.getAttribute('aria-expanded')).toBe('true');expect(f.nativeElement.querySelector('.links').classList.contains('expanded')).toBe(true);});
 it('mantiene las opciones del chofer y se cierra al seleccionar una',()=>{const f=setup();expect(f.componentInstance.items().some(i=>i.path==='/almacen/usuarios')).toBe(false);expect(f.componentInstance.items().some(i=>i.path==='/reparto/ruta')).toBe(true);f.componentInstance.expanded.set(true);f.detectChanges();f.nativeElement.querySelector('a').click();f.detectChanges();expect(f.componentInstance.expanded()).toBe(false);});
});
