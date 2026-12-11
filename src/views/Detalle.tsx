import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Proyecto } from '../../shared/tipos'
import { useApp } from '../store'
import { useAcciones } from '../lib/acciones'
import { C, MESES, MS, MSL } from '../lib/const'
import { ejec, ejecG, fijo, gastos, mto, pagP, rubrosP, sumMeses } from '../lib/calc'
import { fechaMes, fmt, fmt0, hoy, nuevoId, pct } from '../lib/format'
import { useModales } from '../components/modals'
import { Bar, Btn, Card, CardHead, cx, Empty, fld, Ib, Kpi, Kpis, Mtag, Sep, Tw } from '../components/ui'

/** Fila para agregar un rubro al proyecto. */
function FilaAlta({ p, m }: { p: Proyecto; m: number }) {
  const { cfg, toast, setDetM } = useApp()
  const acc = useAcciones()
  const [mes, setMes] = useState(m)
  const [fecha, setFecha] = useState(() => fechaMes(cfg.anio, m))
  const [d, setD] = useState('')
  const [pr, setPr] = useState('')
  const [v, setV] = useState('')
  const refD = useRef<HTMLInputElement>(null)
  const refV = useRef<HTMLInputElement>(null)

  const agregar = () => {
    const val = Number(v) || 0
    const des = d.trim().toUpperCase()
    if (!des) {
      toast('INGRESE EL RUBRO')
      return refD.current?.focus()
    }
    if (val <= 0) {
      toast('INGRESE EL MONTO DEL RUBRO')
      return refV.current?.focus()
    }
    acc.addGasto(p.id, mes, { id: nuevoId(), d: des, pr: pr.trim().toUpperCase(), v: val, fe: fecha })
    toast('RUBRO EN ' + MSL[mes - 1] + ' · ' + fmt0(val))
    setD('')
    setPr('')
    setV('')
    setDetM(mes)
    refD.current?.focus()
  }
  const enter = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter') {
      ev.preventDefault()
      agregar()
    }
  }
  return (
    <tr className="addg">
      <td>
        <select
          aria-label="MES QUE AFECTA" value={mes}
          onChange={(ev) => {
            setMes(Number(ev.target.value))
            setFecha(fechaMes(cfg.anio, Number(ev.target.value)))
          }}
        >
          {MSL.map((lb, i) => (
            <option key={lb} value={i + 1}>{lb}</option>
          ))}
        </select>
      </td>
      <td>
        <input aria-label="FECHA" type="date" value={fecha} onChange={(ev) => setFecha(ev.target.value)} onKeyDown={enter} />
      </td>
      <td>
        <input ref={refD} aria-label="RUBRO" placeholder="EJ. ALQUILER DE CARPAS" value={d} onChange={(ev) => setD(ev.target.value)} onKeyDown={enter} />
      </td>
      <td>
        <input aria-label="PROVEEDOR" placeholder="PROVEEDOR" value={pr} onChange={(ev) => setPr(ev.target.value)} onKeyDown={enter} />
      </td>
      <td>
        <input ref={refV} aria-label="MONTO" className="!text-right" type="number" step="0.01" placeholder="0.00" value={v} onChange={(ev) => setV(ev.target.value)} onKeyDown={enter} />
      </td>
      <td className="text-center">
        <Ib title="AGREGAR RUBRO" onClick={agregar}>✓</Ib>
      </td>
    </tr>
  )
}

/** Ajuste del monto asignado al mes. */
function Asignacion({ p, m, a }: { p: Proyecto; m: number; a: number }) {
  const { toast } = useApp()
  const acc = useAcciones()
  const [v, setV] = useState(a ? String(a) : '')
  const ok = () => {
    acc.setMonto(p.id, m, Number(v) || 0)
    toast('ASIGNACIÓN ACTUALIZADA')
  }
  return (
    <div className="mt-[5px] flex gap-1.5">
      <input
        aria-label="AJUSTAR ASIGNACIÓN" className={fld + ' !h-[30px] w-full'} type="number" step="0.01" placeholder="0.00"
        value={v} onChange={(ev) => setV(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && ok()}
      />
      <Btn sm onClick={ok}>
        OK
      </Btn>
    </div>
  )
}

/** Detalle de un proyecto: rubros de gasto mes a mes. */
export function Detalle() {
  const { cfg, proys, det, detM, setDetM, nomEmp } = useApp()
  const acc = useAcciones()
  const mod = useModales()
  const p = det ? proys[det] : undefined
  if (!p)
    return (
      <Card>
        <Empty>SELECCIONE UN PROYECTO EN EL MENÚ</Empty>
      </Card>
    )

  // Mes de trabajo: el elegido o, si no hay, el primero con movimiento.
  const m = detM >= 1 && detM <= 12 ? detM : MESES.find((i) => mto(p, i) || gastos(p, i).length) || hoy.getMonth() + 1
  const F = fijo(p)
  const A = sumMeses(p)
  const E = pagP(p)
  const a = mto(p, m)
  const g = gastos(p, m)
  const e = ejecG(p, m)
  const sal = a - e
  const excede = sal < -0.009

  return (
    <>
      <Bar>
        <span className="lbl">PROYECTO</span>
        <span className="lbl !text-[10px] !text-rey">{p.nombre}</span>
        <Sep />
        <span className="lbl">EMPRESA</span>
        <span className="lbl">{nomEmp(p.empresa)}</span>
        <Sep />
        <Btn sm onClick={() => mod.editarProyecto(p.id)}>
          EDITAR PROYECTO
        </Btn>
      </Bar>

      <Kpis>
        <Kpi k="TOTAL FIJO" v={fmt0(F)} s="CONTRATO DEL PROYECTO" tono="ac" />
        <Kpi k="ASIGNADO AL CALENDARIO" v={fmt0(A)} s={Math.abs(F - A) < 1 ? 'CUADRA CON EL TOTAL' : fmt0(F - A) + ' SIN ASIGNAR'} />
        <Kpi k="GASTADO / PAGADO" v={fmt0(E)} s={pct(E, F) + '% DEL TOTAL'} bar={pct(E, F)} />
        <Kpi k="SALDO POR GASTAR" v={fmt0(F - E)} s="SOBRE EL TOTAL FIJO" />
        <Kpi k="RUBROS REGISTRADOS" v={String(rubrosP(p))} s="EN TODO EL EJERCICIO" />
      </Kpis>

      <Card>
        <CardHead titulo="MES DE TRABAJO" hint="EL SALDO BAJA CON CADA RUBRO QUE REGISTRE" />
        <div className="flex flex-wrap gap-1 p-3.5">
          {MS.map((lb, i) => {
            const k = i + 1
            const aa = mto(p, k)
            const ss = aa - ejec(p, k)
            const nn = gastos(p, k).length
            const on = k === m
            const tono = on ? 'text-rey' : nn && ss < -0.009 ? 'text-bad' : nn && ss <= 0.009 ? 'text-rey' : 'text-ink2'
            return (
              <button
                key={lb} type="button" aria-pressed={on} onClick={() => setDetM(k)}
                className={cx('min-w-[74px] rounded-ui border px-[9px] py-[5px] text-center', on ? 'border-rey bg-tint' : 'border-line bg-white')}
              >
                <span className={cx('block text-[8.5px] font-semibold tracking-[.12em]', on ? 'text-rey' : 'text-mut2')}>{lb}</span>
                <b className={cx('mt-0.5 block text-[10px] font-semibold', tono)}>{aa || nn ? fmt0(ss) : '–'}</b>
              </button>
            )
          })}
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] border-t border-line2 *:border-r *:border-line2 *:px-3.5 *:py-3 *:last:border-r-0">
          <div>
            <div className="lbl tracking-[.13em]">ASIGNADO A {MSL[m - 1]}</div>
            <div className="mt-1 text-[16px] font-semibold">{fmt0(a)}</div>
          </div>
          <div>
            <div className="lbl tracking-[.13em]">GASTOS REGISTRADOS</div>
            <div className="mt-1 text-[16px] font-semibold text-rey">{fmt0(e)}</div>
          </div>
          <div>
            <div className="lbl tracking-[.13em]">SALDO DEL MES</div>
            <div className={cx('mt-1 text-[16px] font-semibold', excede ? 'text-bad' : 'text-ink')}>{fmt0(sal)}</div>
          </div>
          <div>
            <div className="lbl tracking-[.13em]">RUBROS DEL MES</div>
            <div className="mt-1 text-[16px] font-semibold">{g.length}</div>
          </div>
          <div>
            <div className="lbl tracking-[.13em]">AJUSTAR ASIGNACIÓN</div>
            <Asignacion key={p.id + '-' + m + '-' + a} p={p} m={m} a={a} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHead titulo={`GASTOS DE ${MSL[m - 1]} ${cfg.anio}`} hint="CADA RUBRO SE APLICA AL MES QUE INDIQUE LA PRIMERA COLUMNA" />
        <Tw>
          <table className="gx">
            <thead>
              <tr>
                <th className="w-[118px]">MES QUE AFECTA</th>
                <th className="w-[110px]">FECHA</th>
                <th>RUBRO / CONCEPTO</th>
                <th className="w-[180px]">PROVEEDOR</th>
                <th className="r w-[120px]">MONTO</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {!g.length && (
                <tr>
                  <td colSpan={6}>
                    <Empty className="!py-[26px]">SIN RUBROS REGISTRADOS EN ESTE MES</Empty>
                  </td>
                </tr>
              )}
              {g.map((x) => (
                <tr key={x.id}>
                  <td>
                    <Mtag>{MSL[m - 1]}</Mtag>
                  </td>
                  <td className="text-mut">{x.fe}</td>
                  <td className="font-semibold tracking-[.05em]">{x.d}</td>
                  <td className="text-mut">{x.pr}</td>
                  <td className="r font-semibold">{fmt(Number(x.v) || 0)}</td>
                  <td className="text-center">
                    <Ib title="ELIMINAR RUBRO" onClick={() => acc.delGasto(p.id, m, x.id)}>✕</Ib>
                  </td>
                </tr>
              ))}
              <FilaAlta key={p.id + '-' + m} p={p} m={m} />
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>TOTAL REGISTRADO EN {MSL[m - 1]}</td>
                <td className="r">{fmt(e)}</td>
                <td />
              </tr>
              <tr style={{ color: excede ? C.bad : C.rey }}>
                <td colSpan={4}>{excede ? 'EXCEDE LO ASIGNADO EN' : 'SALDO DISPONIBLE DEL MES'}</td>
                <td className="r">{fmt(Math.abs(sal))}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </Tw>
      </Card>

      <Card>
        <CardHead titulo="RESUMEN ANUAL DEL PROYECTO" hint="ASIGNADO VS GASTADO" />
        <Tw>
          <table className="gx">
            <thead>
              <tr>
                <th>MES</th>
                <th className="r">ASIGNADO</th>
                <th className="r">GASTADO</th>
                <th className="r">SALDO</th>
                <th className="r">RUBROS</th>
                <th className="r">AVANCE</th>
              </tr>
            </thead>
            <tbody>
              {MESES.map((i) => {
                const aa = mto(p, i)
                const ee = ejec(p, i)
                const ss = aa - ee
                const nn = gastos(p, i).length
                return (
                  <tr key={i} className={i === m ? 'bg-tint' : ''}>
                    <td className="font-semibold tracking-[.08em]">{MSL[i - 1]}</td>
                    <td className="r">{aa ? fmt0(aa) : '–'}</td>
                    <td className={'r ' + (ee ? 'font-semibold text-rey' : 'text-mut2')}>{ee ? fmt0(ee) : '–'}</td>
                    <td className="r" style={{ color: ss < -0.009 ? C.bad : '#344054' }}>{aa || nn ? fmt0(ss) : '–'}</td>
                    <td className="r">{nn || '–'}</td>
                    <td className="r">{aa ? pct(ee, aa) + '%' : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>TOTAL AÑO</td>
                <td className="r">{fmt0(A)}</td>
                <td className="r">{fmt0(E)}</td>
                <td className="r">{fmt0(A - E)}</td>
                <td className="r">{rubrosP(p)}</td>
                <td className="r">{pct(E, A)}%</td>
              </tr>
            </tfoot>
          </table>
        </Tw>
      </Card>
    </>
  )
}
