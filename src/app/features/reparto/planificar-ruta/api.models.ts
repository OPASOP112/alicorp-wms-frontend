export interface PlanRepartoRequestDTO {idCamion:number;fechaRuta:string;ordenesIds:number[];}
export interface ParadaRepartoResponseDTO {idOrden:number;idRuta:number;secuencia:number;fechaRuta:string;idCamion:number;placa:string;numeroOrden:string;cliente:string;direccion:string;estado:string;}
export interface PedidoRutaResponseDTO {idOrden:number;numeroOrden:string;cliente:string;direccion:string;estado:string;}
