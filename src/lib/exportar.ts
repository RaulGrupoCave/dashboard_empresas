import type { Cfg, Proyecto } from '../../shared/tipos'
import { MSL } from './const'
import { fijo, gastos, mto, pag, pagP, serieMes, tot, totFijo } from './calc'
import { pct } from './format'

const q = (s: unknown) => '"' + String(s ?? '').replace(/"/g, '""') + '"'
const nomEmp = (cfg: Cfg, e: number) => (Number(e) === 1 ? cfg.e1 : cfg.e2)

/** Calendario de pagos en CSV. */
export function csvFlujo(ps: Proyecto[], cfg: Cfg): string {
  const L = [['EMPRESA', 'PROYECTO', 'TOTAL FIJO', ...MSL, 'PROGRAMADO', 'PAGADO', 'SALDO', 'AVANCE %'].join(',')]
  ps.forEach((p) => {
    let t = 0
    let g = 0
    const c: string[] = []
    for (let m = 1; m <= 12; m++) {
      const x = mto(p, m)
      t += x
      if (pag(p, m)) g += x
      c.push(x ? x.toFixed(2) + (pag(p, m) ? ' [PAGADO]' : '') : '')
    }
    const f = fijo(p)
    L.push([q(nomEmp(cfg, p.empresa)), q(p.nombre), f.toFixed(2), ...c, t.toFixed(2), g.toFixed(2), (f - g).toFixed(2), pct(g, f)].join(','))
  })
  const sm = serieMes(ps)
  const k = tot(ps, 1, 12)
  const F = totFijo(ps)
  const G = ps.reduce((s, p) => s + pagP(p), 0)
  L.push(['', 'TOTAL', F.toFixed(2), ...sm.map((d) => d.t.toFixed(2)), k.t.toFixed(2), G.toFixed(2), (F - G).toFixed(2), pct(G, F)].join(','))
  L.push(['', 'PAGADO MES', '', ...sm.map((d) => d.g.toFixed(2)), '', '', '', ''].join(','))
  return L.join('\n')
}

/** Gastos de toda una empresa en CSV. */
export function csvGastosEmpresa(ps: Proyecto[], nombre: string): string {
  const L = [['EMPRESA', 'MES QUE AFECTA', 'PROYECTO', 'FECHA', 'RUBRO', 'PROVEEDOR', 'MONTO'].join(',')]
  ps.forEach((p) => {
    for (let i = 1; i <= 12; i++)
      gastos(p, i).forEach((x) =>
        L.push([q(nombre), MSL[i - 1], q(p.nombre), q(x.fe), q(x.d), q(x.pr), (Number(x.v) || 0).toFixed(2)].join(',')),
      )
  })
  return L.join('\n')
}

/** Gastos de un proyecto en CSV. */
export function csvGastosProyecto(p: Proyecto): string {
  const L = [['MES', 'FECHA', 'RUBRO', 'PROVEEDOR', 'MONTO'].join(',')]
  for (let i = 1; i <= 12; i++)
    gastos(p, i).forEach((x) => L.push([MSL[i - 1], q(x.fe), q(x.d), q(x.pr), (Number(x.v) || 0).toFixed(2)].join(',')))
  return L.join('\n')
}

/** Descarga un archivo de texto en el navegador. */
export function bajar(nombre: string, texto: string): boolean {
  try {
    // El BOM hace que Excel abra el CSV con los acentos correctos.
    const bl = new Blob([nombre.endsWith('.csv') ? '\uFEFF' + texto : texto], { type: 'text/plain;charset=utf-8' })
    const u = URL.createObjectURL(bl)
    const a = document.createElement('a')
    a.href = u
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(u), 2000)
    return true
  } catch {
    return false
  }
}
