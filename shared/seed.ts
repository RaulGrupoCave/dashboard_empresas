import type { Cfg, Proyecto } from './tipos'

export const CFG_INICIAL: Cfg = { anio: 2027, e1: 'EMPRESA 1', e2: 'EMPRESA 2' }

/** [id, empresa, nombre, orden, monto mensual, mes desde, mes hasta] */
const BASE: [string, number, string, number, number, number, number][] = [
  ['e1-c', 1, 'PROYECTO C', 10, 33120, 1, 5],
  ['e1-p', 1, 'PROYECTO P', 20, 27610, 1, 7],
  ['e1-s', 1, 'PROYECTO S', 30, 15190, 1, 8],
  ['e1-t', 1, 'PROYECTO T', 40, 39500, 1, 12],
  ['e2-c', 2, 'PROYECTO C', 10, 33120, 1, 5],
  ['e2-p', 2, 'PROYECTO P', 20, 27610, 1, 7],
  ['e2-s', 2, 'PROYECTO S', 30, 15190, 1, 8],
  ['e2-t', 2, 'PROYECTO T', 40, 39500, 1, 12],
  ['e2-a', 2, 'PROYECTO A', 50, 112500, 3, 3],
  ['e2-f', 2, 'PROYECTO F', 60, 420000, 5, 5],
  ['e2-pa1', 2, 'PROYECTO PA1', 70, 17700, 1, 12],
  ['e2-pa2', 2, 'PROYECTO PA2', 80, 11900, 1, 12],
  ['e2-dcb', 2, 'PROYECTO DCB', 90, 330000, 3, 3],
]

/** Flujo inicial: los 13 proyectos base de ambas empresas, sin pagos. */
export function semilla(): Proyecto[] {
  return BASE.map(([id, empresa, nombre, orden, mto, desde, hasta]) => {
    const meses: Proyecto['meses'] = {}
    let total = 0
    for (let i = desde; i <= hasta; i++) {
      meses[i] = { m: mto, p: 0, f: null }
      total += mto
    }
    return { id, empresa, nombre, orden, total, meses }
  })
}
