/* Ventanas modales: proyecto, celda, pago rápido y confirmación. */
import { useState } from 'react'
import type { Proyecto } from '../../shared/tipos'
import { useApp } from '../store'
import { MS, MSL } from '../lib/const'
import { mto, sumMeses } from '../lib/calc'
import { clon, fechaHoy, fmt0, hoy, uid } from '../lib/format'
import { cx, Fg, inp, Modal, Note } from './ui'

/** Alta y edición de un proyecto. */
export function EditorProyecto({ p: orig, emp }: { p?: Proyecto; emp?: number }) {
  const { cfg, lista, put, toast } = useApp()
  const nuevo = !orig
  const [p] = useState<Proyecto>(
    () => orig || { id: uid(), empresa: emp === 2 ? 2 : 1, nombre: '', orden: (lista.length + 1) * 10, total: null, meses: {} },
  )
  const base = (() => {
    for (let m = 1; m <= 12; m++) if (mto(p, m)) return mto(p, m)
    return 0
  })()
  const [nombre, setNombre] = useState(p.nombre)
  const [total, setTotal] = useState(p.total != null ? String(p.total) : nuevo ? '' : String(sumMeses(p)))
  const [empresa, setEmpresa] = useState(Number(p.empresa) === 2 ? 2 : 1)
  const [mensual, setMensual] = useState(base ? String(base) : '')
  const [tocado, setTocado] = useState(false)
  const [sel, setSel] = useState<number[]>(() => MS.map((_, i) => i + 1).filter((m) => mto(p, m)))

  const guardar = () => {
    const n = nombre.trim().toUpperCase()
    if (!n) {
      toast('INGRESE EL NOMBRE DEL PROYECTO')
      return false
    }
    if (!sel.length) {
      toast('SELECCIONE AL MENOS UN MES')
      return false
    }
    const mv = Number(mensual) || 0
    const meses: Proyecto['meses'] = {}
    for (let m = 1; m <= 12; m++) {
      const o = p.meses[m]
      if (sel.includes(m)) {
        // Los meses ya cargados conservan su valor, su estado de pago y sus rubros.
        meses[m] = o && Number(o.m) ? { ...o, m: tocado && mv ? mv : Number(o.m) } : { ...o, m: mv, p: 0, f: null }
      } else if (o?.g?.length) {
        meses[m] = { ...o, m: 0, p: 0, f: null } // se quita el monto pero no se pierden los gastos
      }
    }
    const tf = Number(total) || 0
    put({ id: p.id, empresa, nombre: n, orden: p.orden || (lista.length + 1) * 10, total: tf > 0 ? tf : null, meses })
    toast(nuevo ? 'PROYECTO CREADO' : 'PROYECTO ACTUALIZADO')
  }

  return (
    <Modal titulo={nuevo ? 'NUEVO PROYECTO' : 'EDITAR PROYECTO'} okLabel={nuevo ? 'CREAR PROYECTO' : 'GUARDAR CAMBIOS'} onOk={guardar}>
      <Fg label="NOMBRE DEL PROYECTO">
        <input className={inp} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="EJ. PROYECTO C" />
      </Fg>
      <Fg label="TOTAL FIJO DEL PROYECTO (USD)">
        <input className={inp} type="number" step="0.01" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="0.00" />
        <Note>
          ESTE VALOR NO SE RECALCULA: ES EL MONTO TOTAL CONTRATADO. SI LO DEJA VACÍO SE TOMA LA SUMA DEL CALENDARIO.
        </Note>
      </Fg>
      <div className="grid grid-cols-2 gap-2.5">
        <Fg label="EMPRESA">
          <select className={inp} value={empresa} onChange={(e) => setEmpresa(Number(e.target.value))}>
            <option value={1}>{cfg.e1}</option>
            <option value={2}>{cfg.e2}</option>
          </select>
        </Fg>
        <Fg label="MONTO MENSUAL (USD)">
          <input
            className={inp} type="number" step="0.01" placeholder="0.00" value={mensual}
            onChange={(e) => {
              setMensual(e.target.value)
              setTocado(true)
            }}
          />
        </Fg>
      </div>
      <div className="mb-[13px]">
        <span className="lbl mb-[5px] block tracking-[.13em]">MESES CON PAGO PROGRAMADO</span>
        <div className="grid grid-cols-6 gap-1">
          {MS.map((lb, i) => {
            const on = sel.includes(i + 1)
            return (
              <button
                key={lb} type="button" aria-pressed={on}
                onClick={() => setSel((s) => (on ? s.filter((x) => x !== i + 1) : [...s, i + 1]))}
                className={cx(
                  'h-7 rounded-[2px] border text-[9px] font-semibold tracking-[.06em]',
                  on ? 'border-rey bg-rey text-white' : 'border-line text-mut',
                )}
              >
                {lb}
              </button>
            )
          })}
        </div>
        <Note>
          SELECCIONE LOS MESES. EL MONTO MENSUAL SE APLICA A LOS MESES NUEVOS; LOS MESES YA CARGADOS CONSERVAN SU VALOR Y SU
          ESTADO DE PAGO.
        </Note>
      </div>
    </Modal>
  )
}

/** Registro rápido de un pago ejecutado. */
export function PagoRapido() {
  const { lista, proys, nomEmp, put, toast } = useApp()
  const [id, setId] = useState(lista[0]?.id || '')
  const [m, setM] = useState(hoy.getMonth() + 1)
  const sugerido = (pid: string, mes: number) => {
    const p = proys[pid]
    return p && mto(p, mes) ? String(mto(p, mes)) : ''
  }
  const [v, setV] = useState(() => sugerido(id, m))

  const guardar = () => {
    const p = proys[id]
    if (!p) return false
    const val = Number(v) || mto(p, m)
    if (!val) {
      toast('INGRESE EL MONTO')
      return false
    }
    const np = clon(p)
    np.meses[m] = { ...np.meses[m], m: val, p: 1, f: fechaHoy() }
    put(np)
    toast('PAGO REGISTRADO · ' + MS[m - 1] + ' ' + fmt0(val))
  }

  return (
    <Modal titulo="REGISTRAR PAGO EJECUTADO" okLabel="REGISTRAR PAGO" onOk={guardar}>
      <Fg label="PROYECTO">
        <select
          className={inp} value={id}
          onChange={(e) => {
            setId(e.target.value)
            setV(sugerido(e.target.value, m))
          }}
        >
          {lista.map((p) => (
            <option key={p.id} value={p.id}>
              {nomEmp(p.empresa)} · {p.nombre}
            </option>
          ))}
        </select>
      </Fg>
      <Fg label="MES">
        <select
          className={inp} value={m}
          onChange={(e) => {
            setM(Number(e.target.value))
            setV(sugerido(id, Number(e.target.value)))
          }}
        >
          {MSL.map((lb, i) => (
            <option key={lb} value={i + 1}>
              {lb}
            </option>
          ))}
        </select>
      </Fg>
      <Fg label="MONTO REGISTRADO">
        <input className={inp} type="number" step="0.01" placeholder="0.00" value={v} onChange={(e) => setV(e.target.value)} />
      </Fg>
      <Note>SI EL MES NO TIENE MONTO PROGRAMADO, SE CREA CON EL VALOR INGRESADO Y SE MARCA COMO PAGADO.</Note>
    </Modal>
  )
}

export function Confirmar({ titulo, msg, okLabel = 'CONFIRMAR', onOk }: { titulo: string; msg: string; okLabel?: string; onOk: () => void }) {
  return (
    <Modal titulo={titulo} okLabel={okLabel} onOk={onOk}>
      <p className="text-[11px] leading-[1.7] tracking-[.04em] text-mut uppercase">{msg}</p>
    </Modal>
  )
}

/** Abre los modales más usados desde cualquier vista. */
export function useModales() {
  const { abrirModal, proys, del, toast } = useApp()
  return {
    nuevoProyecto: (emp?: number) => abrirModal(<EditorProyecto emp={emp} />),
    editarProyecto: (id: string) => proys[id] && abrirModal(<EditorProyecto key={id} p={proys[id]} />),
    pagoRapido: () => abrirModal(<PagoRapido />),
    confirmar: (titulo: string, msg: string, onOk: () => void, okLabel?: string) =>
      abrirModal(<Confirmar titulo={titulo} msg={msg} onOk={onOk} okLabel={okLabel} />),
    eliminarProyecto: (id: string) => {
      const p = proys[id]
      if (!p) return
      abrirModal(
        <Confirmar
          titulo="ELIMINAR PROYECTO"
          msg={'SE ELIMINARÁ "' + p.nombre + '" Y TODO SU CALENDARIO DE PAGOS. ESTA ACCIÓN NO SE PUEDE DESHACER.'}
          okLabel="ELIMINAR"
          onOk={() => {
            del(p.id)
            toast('PROYECTO ELIMINADO')
          }}
        />,
      )
    },
  }
}
