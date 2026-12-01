// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface CamionRequestDTO {
  placa: string;
  marca?: string | null;
  modelo?: string | null;
  capacidadMaximaKg?: number | null;
  capacidadMaximaBultos?: number | null;
  idConductor?: number | null;
}

export interface CamionResponseDTO {
  idCamion: number;
  placa: string;
  marca: string | null;
  modelo: string | null;
  capacidadMaximaKg: number | null;
  capacidadMaximaBultos: number | null;
  idConductor: number | null;
  nombreConductor: string | null;
  estado: string;
  fechaRegistro: string | null;
}

export interface ClienteDTO {
  idCliente?: number | null;
  ruc: string;
  nombre: string;
  apellido: string;
  dni: string;
  razonSocial: string;
  distrito?: string | null;
  direccion: string;
  referencia?: string | null;
  telefono: string;
  estado?: boolean | null;
}

export interface ClienteResponseDTO {
  idCliente: number;
  ruc: string | null;
  nombre: string | null;
  apellido: string | null;
  dni: string | null;
  razonSocial: string | null;
  distrito: string | null;
  direccion: string | null;
  referencia: string | null;
  telefono: string | null;
  estado: boolean;
  fechaRegistro: string | null;
}

export interface ProductoDTO {
  idProducto?: number | null;
  codigoGtin: string;
  nombre: string;
  descripcion?: string | null;
  categoria?: string | null;
  unidadMedida?: string | null;
  peso?: number | null;
  precio: number;
  stockMinimo: number;
  estado?: boolean | null;
  stockDisponible?: number | null;
  ubicacionPasillo?: string | null;
  ubicacionEstante?: string | null;
  ubicacionNivel?: string | null;
}

export interface ProductoResponseDTO {
  idProducto: number;
  codigoGtin: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  unidadMedida: string | null;
  precio: number;
  peso: number | null;
  stockMinimo: number;
  estado: boolean;
  stockDisponible: number | null;
  stockReservado: number;
  stockFisico: number;
  ubicacionPasillo: string | null;
  ubicacionEstante: string | null;
  ubicacionNivel: string | null;
  estadoStock: string | null;
}

export interface UsuarioRequestDTO {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  username: string;
  password: string;
  rol: string;
}

export interface UsuarioResponseDTO {
  idUsuario: number;
  nombre: string | null;
  apellido: string | null;
  dni: string | null;
  email: string | null;
  username: string;
  rol: string;
  estado: boolean;
  creadoPorId: number | null;
  fechaCreacion: string | null;
  ultimoAcceso: string | null;
}


export interface UsuarioUpdateDTO {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  rol: string;
}
export interface PaginaClienteResponseDTO {contenido:ClienteResponseDTO[];numeroPagina:number;tamanoPagina:number;totalRegistros:number;totalPaginas:number;}
export interface PaginaProductoResponseDTO {contenido:ProductoResponseDTO[];numeroPagina:number;tamanoPagina:number;totalRegistros:number;totalPaginas:number;}
export interface PaginaUsuarioResponseDTO {contenido:UsuarioResponseDTO[];numeroPagina:number;tamanoPagina:number;totalRegistros:number;totalPaginas:number;}
export interface PaginaCamionResponseDTO {contenido:CamionResponseDTO[];numeroPagina:number;tamanoPagina:number;totalRegistros:number;totalPaginas:number;}
export interface RetornoCamionRequestDTO {observaciones:string;}
