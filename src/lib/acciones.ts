/* Acciones del administrador sobre pagos y rubros de gasto. */
import type { Gasto, Proyecto } from '../../shared/tipos'
import { useApp } from '../store'
import { MS, MSL } from './const'
import { gastos, mto, pag } from './calc'
import { clon, fechaHoy, fmt0 } from './format'

export function useAcciones() {
  const { proys, porEmp, put, toast } = useApp()

  /** Marca o quita el pago del mes completo. */
  function toggleCelda(id: string, m: number) {
    const p = proys[id]
    if (!p) return
    const x = mto(p, m)
    if (!x) return
    const np = clon(p)
    const era = pag(p, m)
    np.meses[m] = { ...np.meses[m], m: x, p: era ? 0 : 1, f: era ? null : fechaHoy() }
    put(np)
    toast(
      era ? 'PAGO REVERTIDO · ' + p.nombre + ' ' + MS[m - 1] : 'PAGADO · ' + p.nombre + ' ' + MS[m - 1] + ' ' + fmt0(x),
      () => {
        put(clon(p))
        toast('ACCIÓN DESHECHA')
      },
    )
  }

  /** Marca como pagados todos los meses pendientes de un proyecto. */
  function pagarFila(id: string) {
    const p = proys[id]
    if (!p) return
    const np = clon(p)
    let n = 0
    for (let m = 1; m <= 12; m++)
      if (mto(p, m) && !pag(p, m) && !gastos(p, m).length) {
        np.meses[m].p = 1
        np.meses[m].f = fechaHoy()
        n++
      }
    if (!n) return toast('EL PROYECTO YA ESTÁ TOTALMENTE PAGADO')
    put(np)
    toast(n + ' MESES MARCADOS COMO PAGADOS', () => {
      put(clon(p))
      toast('ACCIÓN DESHECHA')
    })
  }

  /** Marca como pagado un mes completo en todos los proyectos de la empresa. */
  function pagarColumna(e: number, m: number) {
    const prev: Proyecto[] = []
    const nuevos: Proyecto[] = []
    porEmp(e).forEach((p) => {
      if (mto(p, m) && !pag(p, m) && !gastos(p, m).length) {
        const np = clon(p)
        np.meses[m].p = 1
        np.meses[m].f = fechaHoy()
        prev.push(clon(p))
        nuevos.push(np)
      }
    })
    if (!nuevos.length) return toast('NO HAY PENDIENTES EN ' + MSL[m - 1])
    put(...nuevos)
    toast(MSL[m - 1] + ' · ' + nuevos.length + ' PAGOS REGISTRADOS', () => {
      put(...prev)
      toast('ACCIÓN DESHECHA')
    })
  }

  /** Cambia el monto asignado a un mes (0 lo quita). Conserva pagos y rubros. */
  function setMonto(id: string, m: number, v: number) {
    const p = proys[id]
    if (!p || v === mto(p, m)) return
    const np = clon(p)
    const old = np.meses[m]
    if (v <= 0 && !(old?.g && old.g.length)) delete np.meses[m]
    else np.meses[m] = { ...old, m: Math.max(0, v), p: old?.p || 0, f: old?.f || null }
    put(np)
  }

  function setTotal(id: string, v: number) {
    const p = proys[id]
    if (!p) return
    const total = v > 0 ? v : null
    if (total === p.total) return
    put({ ...clon(p), total })
  }

  function addGasto(id: string, m: number, g: Gasto) {
    const p = proys[id]
    if (!p) return
    const np = clon(p)
    const c = np.meses[m] || { m: 0, p: 0, f: null }
    c.g = [...(Array.isArray(c.g) ? c.g : []), g]
    np.meses[m] = c
    put(np)
  }

  function delGasto(id: string, m: number, gid: string) {
    const p = proys[id]
    if (!p) return
    const np = clon(p)
    const c = np.meses[m]
    if (!c || !Array.isArray(c.g)) return
    const q = c.g.filter((x) => x.id !== gid)
    if (q.length) c.g = q
    else delete c.g
    if (!Number(c.m) && !c.g) delete np.meses[m]
    put(np)
    toast('RUBRO ELIMINADO', () => {
      put(clon(p))
      toast('ACCIÓN DESHECHA')
    })
  }

  return { toggleCelda, pagarFila, pagarColumna, setMonto, setTotal, addGasto, delGasto }
}
