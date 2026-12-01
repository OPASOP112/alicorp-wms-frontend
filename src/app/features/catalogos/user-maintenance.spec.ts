import {TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {of} from 'rxjs';
import {CatalogPage} from './catalog-page';
import {CatalogApi} from './catalog-api';
import {AuthService} from '../../core/auth/auth-service';
import {UsuarioResponseDTO} from './api.models';
const user:UsuarioResponseDTO={idUsuario:2,nombre:'PRUEBA',apellido:'Usuario',dni:'12345678',email:'prueba@example.invalid',username:'prueba',rol:'OPERARIO_DE_PICKING',estado:true,creadoPorId:null,fechaCreacion:null,ultimoAcceso:null};
describe('Mantenimiento de usuarios',()=>{
 function setup(role='ADMINISTRADOR',username='admin'){const api={page:vi.fn(()=>of({contenido:[user],numeroPagina:0,tamanoPagina:15,totalRegistros:1,totalPaginas:1})),list:()=>of([user]),create:vi.fn(),updateUser:vi.fn(()=>of(user)),deactivateUser:vi.fn(()=>of({...user,estado:false}))};TestBed.configureTestingModule({providers:[{provide:ActivatedRoute,useValue:{snapshot:{data:{catalog:'usuarios'}}}},{provide:AuthService,useValue:{session:()=>({rol:role,username})}},{provide:CatalogApi,useValue:api}]});const fixture=TestBed.createComponent(CatalogPage);return {fixture,page:fixture.componentInstance,api};}
 it('envía datos editables sin usuario ni contraseña',()=>{const {page,api,fixture}=setup();page.editRecord(user);fixture.detectChanges();expect(fixture.nativeElement.querySelector('#field-password')).toBeNull();expect(fixture.nativeElement.querySelector('#field-username')).toBeNull();page.submit();expect(api.updateUser).toHaveBeenCalledWith(2,{nombre:'PRUEBA',apellido:'Usuario',dni:'12345678',email:'prueba@example.invalid',rol:'OPERARIO_DE_PICKING'});expect(api.create).not.toHaveBeenCalled();});
 it('almacén no ofrece mantenimiento de administradores',()=>{const {page}=setup('ENCARGADO_DE_ALMACEN');page.editRecord({...user,rol:'ADMINISTRADOR'});expect(page.editing()).toBe(false);});
 it('no permite desactivar la propia cuenta',()=>{const {page,api}=setup('ADMINISTRADOR','prueba');page.requestDeactivation(user);page.confirmDeactivation();expect(api.deactivateUser).not.toHaveBeenCalled();});
 it('vuelve a exigir credenciales para un alta nueva',()=>{const {page}=setup();page.editRecord(user);page.cancel();page.openForm();expect(page.form.controls['password'].enabled).toBe(true);expect(page.form.controls['username'].enabled).toBe(true);expect(page.form.invalid).toBe(true);});
});
