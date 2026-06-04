export type Rol = 'admin' | 'supervisor' | 'almacenero'

export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: Rol
  avatar_url?: string
  created_at: string
}

export interface Area {
  id: string
  nombre: string
  codigo: string
  responsable?: string
}

export interface Trabajador {
  id: string
  dni: string
  nombres: string
  apellidos: string
  cargo: string
  area_id: string
  area?: Area
  activo: boolean
  foto_url?: string
  talla_casco?: string
  talla_chaleco?: string
  talla_zapatos?: string
  created_at: string
}

export type CategoriaEPP =
  | 'cabeza'
  | 'ojos_cara'
  | 'respiratorio'
  | 'manos'
  | 'pies'
  | 'cuerpo'
  | 'auditivo'
  | 'caidas'

export interface EPPCatalogo {
  id: string
  codigo: string
  nombre: string
  descripcion?: string
  categoria: CategoriaEPP
  tiene_talla: boolean
  vida_util_dias?: number
  imagen_url?: string
  activo: boolean
}

export interface Inventario {
  id: string
  epp_id: string
  epp?: EPPCatalogo
  stock_actual: number
  stock_minimo: number
  stock_maximo: number
  ubicacion?: string
  updated_at: string
}

export type EstadoEntrega = 'pendiente' | 'firmado' | 'anulado'

export interface Entrega {
  id: string
  folio: string
  trabajador_id: string
  trabajador?: Trabajador
  registrado_por: string
  registrado_por_usuario?: Usuario
  fecha_entrega: string
  estado: EstadoEntrega
  firma_url?: string
  foto_url?: string
  observaciones?: string
  created_at: string
  detalle?: EntregaDetalle[]
}

export interface EntregaDetalle {
  id: string
  entrega_id: string
  epp_id: string
  epp?: EPPCatalogo
  cantidad: number
  talla?: string
}

export type EstadoOrden = 'pendiente' | 'aprobada' | 'recibida' | 'cancelada'

export interface OrdenReposicion {
  id: string
  epp_id: string
  epp?: EPPCatalogo
  cantidad_solicitada: number
  cantidad_recibida?: number
  estado: EstadoOrden
  generada_automatico: boolean
  proveedor?: string
  fecha_estimada?: string
  fecha_recepcion?: string
  created_at: string
}

export interface MovimientoInventario {
  id: string
  epp_id: string
  epp?: EPPCatalogo
  tipo: 'ingreso' | 'egreso' | 'ajuste'
  cantidad: number
  stock_anterior: number
  stock_nuevo: number
  referencia_id?: string
  referencia_tipo?: string
  usuario_id: string
  usuario?: Usuario
  created_at: string
}

export interface DashboardMetrics {
  totalEntregasHoy: number
  totalEntregasSemana: number
  trabajadoresActivos: number
  itemsBajoStock: number
  ordenesPendientes: number
  entregasPorDia: { fecha: string; cantidad: number }[]
  topEPP: { nombre: string; cantidad: number }[]
  alertasStock: Inventario[]
}

// Wizard de entrega
export interface WizardStep1 {
  trabajador: Trabajador | null
}

export interface WizardStep2 {
  items: {
    epp: EPPCatalogo
    cantidad: number
    talla?: string
  }[]
}

export interface WizardStep3 {
  fotoUrl: string | null
  firmaUrl: string | null
}

export interface WizardData {
  step1: WizardStep1
  step2: WizardStep2
  step3: WizardStep3
}
