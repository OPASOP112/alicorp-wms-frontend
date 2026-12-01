import {HttpErrorResponse} from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {debounceTime,Subject,Subscription, finalize, Observable } from 'rxjs';
import { AuthService, normalizeRole, ROLES, Role } from '../../core/auth/auth-service';
import { errorMessage } from '../../core/http/api-error';
import { CatalogApi } from './catalog-api';
import { CATALOGS } from './catalog-config';
import { CatalogKind, CatalogRequests, CatalogResponses, Usuario } from './catalog.models';
@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.scss',
})
export class CatalogPage {
  private readonly api = inject(CatalogApi);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly kind = this.route.snapshot.data['catalog'] as CatalogKind;
  readonly config = CATALOGS[this.kind];
  readonly roles = computed<readonly Role[]>(() => this.auth.session()?.rol === 'ADMINISTRADOR' ? ROLES : ROLES.filter(role => role !== 'ADMINISTRADOR' && role !== 'ENCARGADO_DE_ALMACEN')); 
  readonly rows = signal<CatalogResponses[CatalogKind][]>([]);
  readonly drivers = signal<Usuario[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly returningId=signal<number|null>(null);
  readonly returnNote=new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(200)]});
  readonly deactivatingId = signal<number | null>(null);
  readonly editing = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly notice = signal('');
  readonly driverError = signal('');
  readonly query = signal('');
  readonly page = signal(1);
  readonly pageSize = 15;
  readonly total=signal(0);readonly pageCount=signal(1);
  private pending?:Subscription;private readonly searchChanged=new Subject<void>();
  readonly canCreate = computed(() => {
    const role = this.auth.session()?.rol;
    return !!role && this.config.writeRoles.includes(role);
  });
  readonly filtered = computed(()=>this.rows());
  readonly pages = computed(()=>this.pageCount());
  readonly visible = computed(()=>this.rows());
  readonly form = new FormRecord<FormControl<string | number | null>>({});
  constructor() {
    for (const field of this.config.fields) {
      const validators: ValidatorFn[] = [];
      if (field.required)
        validators.push(Validators.required, (c) =>
          typeof c.value === 'string' && !c.value.trim() ? { whitespace: true } : null,
        );
      if (field.pattern) validators.push(Validators.pattern(field.pattern));
      if (field.maxLength) validators.push(Validators.maxLength(field.maxLength));
      if (field.type === 'email') validators.push(Validators.email);
      if (field.type === 'number')
        validators.push(Validators.min(0), (c) =>
          c.value !== null && c.value !== '' && !Number.isFinite(Number(c.value))
            ? { number: true }
            : null,
        );
      if (field.integer)
        validators.push((c) =>
          c.value !== null && c.value !== '' && !Number.isInteger(Number(c.value))
            ? { integer: true }
            : null,
        );
      this.form.addControl(field.key, new FormControl<string | number | null>('', validators));
    }
    this.searchChanged.pipe(debounceTime(300),takeUntilDestroyed(this.destroy)).subscribe(()=>this.load());
    this.destroy.onDestroy(()=>this.pending?.unsubscribe());
    this.load();
    if (this.route.snapshot.queryParamMap?.get('nuevo') === '1' && this.canCreate()) this.openForm();
  }
  load(): void {
    this.pending?.unsubscribe();
    this.loading.set(true);
    this.error.set('');
    this.pending=this.api
      .page(this.kind,this.page()-1,this.query(),this.pageSize)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.rows.set(result.contenido);this.total.set(result.totalRegistros);this.pageCount.set(Math.max(1,result.totalPaginas));
          if(this.page()>this.pages()){this.page.set(this.pages());this.load();}
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
  }
  filter(value: string): void {
    this.query.set(value);
    this.page.set(1);this.searchChanged.next();
  }
  goToPage(next:number):void {if(next<1||next>this.pages()||this.loading())return;this.page.set(next);this.load();}
  cell(row: CatalogResponses[CatalogKind], key: string): string {
    const value = (row as unknown as Record<string, unknown>)[key];
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'boolean') return value ? 'Activo' : 'Inactivo';
    if (key === 'precio' && typeof value === 'number')
      return value.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return String(value).replaceAll('_', ' ');
  }
  rowId(row: CatalogResponses[CatalogKind]): string {
    return this.cell(row, this.config.id);
  }
  openForm(): void {
    if (!this.canCreate() || this.saving()) return;
    this.form.enable();
    this.editingId.set(null); this.deactivatingId.set(null);
    this.form.reset();
    this.formError.set('');
    this.notice.set('');
    this.editing.set(true);
    if (this.kind === 'camiones') {
      this.driverError.set('');
      this.drivers.set([]);
      this.api
        .list('usuarios')
        .pipe(takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (users) =>
            this.drivers.set(
              users.filter((u) => u.estado && normalizeRole(u.rol) === 'CHOFER_DE_REPARTO'),
            ),
          error: () =>
            this.driverError.set(
              'No se pudo cargar la lista de conductores. Cancela y reintenta o registra el camión sin conductor.',
            ),
        });
    }
  }
  canReturn(row:CatalogResponses[CatalogKind]):boolean{return this.kind==='camiones'&&this.canCreate()&&'estado' in row&&row.estado==='En Ruta';}
  requestReturn(row:CatalogResponses[CatalogKind]){if(!this.canReturn(row)||this.saving())return;this.returnNote.reset();this.returningId.set(Number(this.rowId(row)));this.error.set('');}
  confirmReturn(){const id=this.returningId();if(id===null||this.saving()||!this.canCreate()||this.kind!=='camiones')return;this.returnNote.markAsTouched();if(this.returnNote.invalid||!this.returnNote.value.trim())return;this.saving.set(true);this.error.set('');this.api.returnTruck(id,{observaciones:this.returnNote.value.trim()}).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.saving.set(false))).subscribe({next:()=>{this.returningId.set(null);this.returnNote.reset();this.notice.set('Retorno registrado. El camión está disponible; historial e inventario conservados.');this.load();},error:e=>this.error.set(e instanceof HttpErrorResponse&&typeof e.error?.error==='string'?e.error.error:errorMessage(e))});}
  canMaintain(row: CatalogResponses[CatalogKind]): boolean {
    if (!this.canCreate() || !('estado' in row) || (this.kind === 'camiones' ? row.estado !== 'Disponible' : row.estado !== true)) return false;
    return this.kind !== 'usuarios' || ('rol' in row && this.roles().includes(normalizeRole(row.rol) as Role));
  }
  canDeactivateRow(row: CatalogResponses[CatalogKind]): boolean {
    return this.canMaintain(row) && (this.kind !== 'usuarios' || !('username' in row) || row.username !== this.auth.session()?.username);
  }
  editRecord(row: CatalogResponses[CatalogKind]): void {
    if (!this.canMaintain(row) || this.saving()) return;
    this.openForm(); this.editingId.set(Number(this.rowId(row)));
    const record = row as unknown as Record<string, string | number | null>;
    for (const field of this.config.fields) this.form.controls[field.key].setValue(field.key === 'rol' ? normalizeRole(String(record[field.key] ?? '')) : record[field.key] ?? '');
    if (this.kind === 'usuarios') {this.form.controls['password'].disable(); this.form.controls['username'].disable();}
  }
  requestDeactivation(row: CatalogResponses[CatalogKind]): void {
    if (!this.canDeactivateRow(row) || this.saving()) return;
    this.deactivatingId.set(Number(this.rowId(row))); this.notice.set(''); this.error.set('');
  }
  confirmDeactivation(): void {
    const id = this.deactivatingId();
    if (id === null || this.saving() || !this.canCreate()) return;
    this.saving.set(true); this.error.set('');
    const operation: Observable<CatalogResponses['clientes'] | CatalogResponses['productos'] | CatalogResponses['usuarios'] | CatalogResponses['camiones']> = this.kind === 'camiones' ? this.api.deactivateTruck(id) : this.kind === 'usuarios' ? this.api.deactivateUser(id) : this.kind === 'productos' ? this.api.deactivateProduct(id) : this.api.deactivateCustomer(id);
    operation.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.saving.set(false)))
      .subscribe({next: () => {this.deactivatingId.set(null); this.notice.set('Registro desactivado; historial e inventario conservados.'); this.load();},
        error: e => this.error.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e))});
  }
  cancel(): void {
    if (!this.saving()) {
      this.form.reset();
      this.editing.set(false);
      this.formError.set('');
    }
  }
  private saveCustomer(request: CatalogRequests['clientes']) {
    const id = this.editingId();
    return id === null ? this.api.create('clientes', request) : this.api.updateCustomer(id, request);
  }
  private saveProduct(request: CatalogRequests['productos']) {
    const id = this.editingId();
    return id === null ? this.api.create('productos', request) : this.api.updateProduct(id, request);
  }
  private saveTruck(request: CatalogRequests['camiones']) {const id=this.editingId();return id===null ? this.api.create('camiones',request) : this.api.updateTruck(id,request);}
  private saveUser(request: CatalogRequests['usuarios']) {
    const id = this.editingId();
    return id === null ? this.api.create('usuarios', request) : this.api.updateUser(id, {nombre:request.nombre,apellido:request.apellido,dni:request.dni,email:request.email,rol:request.rol});
  }
  submit(): void {
    if (!this.canCreate() || this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.formError.set('Revisa los campos marcados antes de guardar.');
      return;
    }
    const raw = this.form.getRawValue();
    if (this.kind === 'usuarios' && !this.roles().includes(String(raw['rol']) as typeof ROLES[number])) { this.formError.set('Selecciona un rol válido.'); return; }
    if (this.kind === 'camiones' && raw['idConductor'] != null && raw['idConductor'] !== '' && !this.drivers().some(driver => driver.idUsuario === Number(raw['idConductor']))) { this.formError.set('Selecciona un conductor activo de la lista o registra sin conductor.'); return; }
    const text = (key: string) => String(raw[key] ?? '').trim();
    const numeric = (key: string) =>
      raw[key] === '' || raw[key] == null ? null : Number(raw[key]);
    const request: Observable<CatalogResponses[CatalogKind]> =
      this.kind === 'clientes'
        ? this.saveCustomer({
            ruc: text('ruc'),
            dni: text('dni'),
            nombre: text('nombre'),
            apellido: text('apellido'),
            razonSocial: text('razonSocial'),
            distrito: text('distrito'),
            direccion: text('direccion'),
            referencia: text('referencia'),
            telefono: text('telefono'),
            estado: true,
          })
        : this.kind === 'productos'
          ? this.saveProduct({
              codigoGtin: text('codigoGtin'),
              nombre: text('nombre'),
              descripcion: text('descripcion'),
              categoria: text('categoria'),
              unidadMedida: text('unidadMedida'),
              peso: numeric('peso'),
              precio: numeric('precio')!,
              stockMinimo: numeric('stockMinimo')!,
              stockDisponible: numeric('stockDisponible')!,
              ubicacionPasillo: text('ubicacionPasillo'),
              ubicacionEstante: text('ubicacionEstante'),
              ubicacionNivel: text('ubicacionNivel'),
              estado: true,
            })
          : this.kind === 'usuarios'
            ? this.saveUser({
                nombre: text('nombre'),
                apellido: text('apellido'),
                dni: text('dni'),
                email: text('email'),
                username: text('username'),
                password: String(raw['password'] ?? ''),
                rol: text('rol'),
              })
            : this.saveTruck({
                placa: text('placa'),
                marca: text('marca'),
                modelo: text('modelo'),
                capacidadMaximaKg: numeric('capacidadMaximaKg'),
                capacidadMaximaBultos: numeric('capacidadMaximaBultos'),
                idConductor: numeric('idConductor'),
              });
    this.saving.set(true);
    this.formError.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.editing.set(false);
          this.notice.set('Registro guardado correctamente.');
          this.load();
        },
        error: (e) => {
          this.formError.set(e instanceof HttpErrorResponse && e.status === 400 && typeof e.error?.error === 'string' ? e.error.error : errorMessage(e));
          this.form.controls['password']?.reset();
        },
      });
  }
}




