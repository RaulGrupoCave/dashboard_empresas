/* Tipos compartidos entre la web (src/) y el servidor (netlify/functions/). */

/** Rubro de gasto registrado contra un mes de un proyecto. */
export interface Gasto {
  id: string
  /** Rubro / concepto */
  d: string
  /** Proveedor */
  pr: string
  /** Monto */
  v: number
  /** Fecha del comprobante (AAAA-MM-DD) */
  fe: string
}

/** Celda del calendario: un mes de un proyecto. */
export interface Celda {
  /** Monto asignado al mes */
  m: number
  /** 1 = pagado, 0 = pendiente */
  p: number
  /** Fecha en que se marcó pagado */
  f: string | null
  /** Rubros de gasto del mes */
  g?: Gasto[]
}

export interface Proyecto {
  id: string
  empresa: number
  nombre: string
  orden: number
  /** Total fijo contratado. null = se toma la suma del calendario. */
  total: number | null
  /** Clave = número de mes (1..12) */
  meses: Record<string, Celda>
}

export interface Cfg {
  anio: number
  e1: string
  e2: string
}

export interface Estado {
  cfg: Cfg
  proys: Record<string, Proyecto>
}

/** Conjunto de cambios que el administrador envía al servidor. */
export interface Lote {
  cfg?: Cfg
  put?: Proyecto[]
  del?: string[]
}

export type Rol = 'admin' | 'empresa1' | 'empresa2'

export interface Sesion {
  usuario: string
  rol: Rol
  /** 0 = ve las dos empresas (administrador) */
  empresa: 0 | 1 | 2
  puedeEditar: boolean
}
