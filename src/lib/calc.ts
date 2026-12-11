/* Cálculos del flujo: funciones puras sobre los proyectos. */
import type { Gasto, Proyecto } from '../../shared/tipos'
import { hoy } from './format'

export const ordenar = (proys: Record<string, Proyecto>) =>
  Object.values(proys).sort(
    (a, b) => a.empresa - b.empresa || (a.orden || 0) - (b.orden || 0) || String(a.nombre).localeCompare(String(b.nombre)),
  )

/** Monto asignado al mes. */
export const mto = (p: Proyecto, m: number) => Number(p.meses?.[m]?.m) || 0
export const gastos = (p: Proyecto, m: number): Gasto[] => {
  const c = p.meses?.[m]
  return c && Array.isArray(c.g) ? c.g : []
}
/** Suma de los rubros de gasto del mes. */
export const ejecG = (p: Proyecto, m: number) => gastos(p, m).reduce((t, x) => t + (Number(x.v) || 0), 0)
/** Ejecutado del mes: los rubros si existen; si no, el mes completo cuando está marcado pagado. */
export function ejec(p: Proyecto, m: number) {
  const c = p.meses?.[m]
  if (!c) return 0
  if (gastos(p, m).length) return ejecG(p, m)
  return c.p ? Number(c.m) || 0 : 0
}
export const saldoM = (p: Proyecto, m: number) => mto(p, m) - ejec(p, m)
export const pag = (p: Proyecto, m: number) => {
  const a = mto(p, m)
  return a > 0 && ejec(p, m) >= a - 0.009
}
export const venc = (p: Proyecto, m: number, anio: number) =>
  mto(p, m) > 0 &&
  !pag(p, m) &&
  (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && m < hoy.getMonth() + 1))

export const sumMeses = (p: Proyecto) => {
  let t = 0
  for (let m = 1; m <= 12; m++) t += mto(p, m)
  return t
}
/** Total fijo contratado (o la suma del calendario si no se definió). */
export const fijo = (p: Proyecto) => (p.total != null ? Number(p.total) || 0 : sumMeses(p))
export const pagP = (p: Proyecto) => {
  let t = 0
  for (let m = 1; m <= 12; m++) t += ejec(p, m)
  return t
}
export const rubrosP = (p: Proyecto) => {
  let n = 0
  for (let m = 1; m <= 12; m++) n += gastos(p, m).length
  return n
}
export const totFijo = (ps: Proyecto[]) => ps.reduce((t, p) => t + fijo(p), 0)
export const sumEmp = (ps: Proyecto[]) => ps.reduce((t, p) => t + sumMeses(p), 0)

/** Totales de un rango de meses: programado (t), pagado (g), pendiente (p). */
export function tot(ps: Proyecto[], d: number, h: number) {
  let t = 0
  let g = 0
  ps.forEach((p) => {
    for (let m = d; m <= h; m++) {
      const x = mto(p, m)
      if (!x) continue
      t += x
      g += ejec(p, m)
    }
  })
  return { t, g, p: t - g }
}

export interface PuntoMes {
  m: number
  t: number
  g: number
  p: number
}
export function serieMes(ps: Proyecto[]): PuntoMes[] {
  const a: PuntoMes[] = []
  for (let m = 1; m <= 12; m++) {
    let t = 0
    let g = 0
    ps.forEach((p) => {
      const x = mto(p, m)
      if (x) {
        t += x
        g += ejec(p, m)
      }
    })
    a.push({ m, t, g, p: t - g })
  }
  return a
}

export type FiltroEstado = 'todos' | 'pend' | 'pag' | 'venc'
export function filtrar(ps: Proyecto[], q: string, estado: FiltroEstado, anio: number) {
  const Q = q.trim().toUpperCase()
  return ps.filter((p) => {
    if (Q && String(p.nombre).toUpperCase().indexOf(Q) < 0) return false
    if (estado === 'todos') return true
    for (let m = 1; m <= 12; m++) {
      if (!mto(p, m)) continue
      if (estado === 'pag' && pag(p, m)) return true
      if (estado === 'pend' && !pag(p, m)) return true
      if (estado === 'venc' && venc(p, m, anio)) return true
    }
    return false
  })
}
