import type {ClienteDTO,ClienteResponseDTO,ProductoDTO,ProductoResponseDTO,UsuarioRequestDTO,UsuarioResponseDTO,CamionRequestDTO,CamionResponseDTO} from './api.models';
export type ClienteRequest=ClienteDTO;
export type Cliente=ClienteResponseDTO;
export type ProductoRequest=ProductoDTO;
export type Producto=ProductoResponseDTO;
export type UsuarioRequest=UsuarioRequestDTO;
export type Usuario=UsuarioResponseDTO;
export type CamionRequest=CamionRequestDTO;
export type Camion=CamionResponseDTO;
export interface CatalogResponses {clientes:Cliente;productos:Producto;usuarios:Usuario;camiones:Camion;}
export interface CatalogRequests {clientes:ClienteRequest;productos:ProductoRequest;usuarios:UsuarioRequest;camiones:CamionRequest;}
export type CatalogKind=keyof CatalogResponses;
