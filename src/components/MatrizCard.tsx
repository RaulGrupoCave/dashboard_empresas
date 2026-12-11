/* Calendario de pagos de una empresa: proyectos × 12 meses. */
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Proyecto } from '../../shared/tipos'
import { useApp } from '../store'
import { useAcciones } from '../lib/acciones'
import { C, MESES, MS } from '../lib/const'
import { ejec, fijo, filtrar, gastos, mto, pag, pagP, serieMes, sumMeses, totFijo, venc } from '../lib/calc'
import type { FiltroEstado } from '../lib/calc'
import { fmt0, fmtC, pct } from '../lib/format'
import { useModales } from './modals'
import { Btn, Card, CardHead, Dif, Empty, Ib, Pct, Tw } from './ui'

type Edicion = { id: string; m: number } | { id: string; total: true } | null

/** Campo numérico para editar un monto dentro de la tabla. */
function EnLinea({ valor, onFin, onCancel }: { valor: number; onFin: (v: number, sig: number) => void; onCancel: () => void }) {
  const [txt, setTxt] = useState(valor ? String(valor) : '')
  const hecho = useRef(false)
  const fin = (sig: number) => {
    if (hecho.current) return
    hecho.current = true
    onFin(txt === '' ? 0 : Number(txt) || 0, sig)
  }
  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      fin(0)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      fin(e.shiftKey ? -1 : 1)
    } else if (e.key === 'Escape') {
      hecho.current = true
      onCancel()
    }
  }
  return (
    <input
      autoFocus
      type="number"
      step="0.01"
      value={txt}
      onChange={(e) => setTxt(e.target.value)}
      onFocus={(e) => e.target.select()}
      onKeyDown={tecla}
      onBlur={() => fin(0)}
      className="h-[26px] w-full min-w-[70px] rounded-[2px] border-[1.5px] border-rey-c bg-white px-1.5 text-right text-[10.5px] font-semibold text-ink tabular-nums focus:ring-2 focus:ring-tint focus:outline-none"
    />
  )
}

interface Props {
  e: number
  /** Solo lectura (siempre es así para los usuarios de empresa). */
  ro?: boolean
  q?: string
  estado?: FiltroEstado
}

export function MatrizCard({ e, ro: roProp, q = '', estado = 'todos' }: Props) {
  const { admin, cfg, porEmp, nomEmp, abrirDet } = useApp()
  const acc = useAcciones()
  const mod = useModales()
  const [ed, setEd] = useState<Edicion>(null)
  const ro = roProp || !admin

  const ps = filtrar(porEmp(e), q, estado, cfg.anio)
  const F = totFijo(ps)
  const G = ps.reduce((t, p) => t + pagP(p), 0)

  const cabecera = (
    <CardHead
      titulo={`${nomEmp(e)} · CALENDARIO DE PAGOS ${cfg.anio}`}
      hint={`${ro ? 'SOLO LECTURA · ' : ''}${ps.length} PROYECTOS · CONTRATADO ${fmt0(F)} · PAGADO ${pct(G, F)}% · DESPLACE LATERALMENTE →`}
    />
  )
  if (!ps.length)
    return (
      <Card>
        {cabecera}
        <Empty>
          <p>SIN PROYECTOS{q || estado !== 'todos' ? ' PARA EL FILTRO APLICADO' : ''}</p>
          {!ro && (
            <Btn pri className="mt-3.5" onClick={() => mod.nuevoProyecto(e)}>
              + AGREGAR PROYECTO
            </Btn>
          )}
        </Empty>
      </Card>
    )

  const celda = (p: Proyecto, m: number) => {
    const a = mto(p, m)
    const nr = gastos(p, m).length
    const editando = ed && 'm' in ed && ed.id === p.id && ed.m === m

    if (editando)
      return (
        <td key={m} className="cd">
          <div className="cw">
            <EnLinea
              valor={a}
              onCancel={() => setEd(null)}
              onFin={(v, sig) => {
                acc.setMonto(p.id, m, v)
                const t = m + sig
                // Tab pasa al mes siguiente si ese mes se edita en línea (sin rubros)
                setEd(sig && t >= 1 && t <= 12 && !gastos(p, t).length ? { id: p.id, m: t } : null)
              }}
            />
          </div>
        </td>
      )

    // Mes vacío
    if (!a && !nr)
      return (
        <td key={m} className="cd">
          <div className="cw">
            <span className="ckx" />
            {ro ? (
              <span className="cell e">–</span>
            ) : (
              <button className="cell e" title="CLIC PARA ASIGNAR EL MONTO DEL MES" onClick={() => setEd({ id: p.id, m })}>
                –
              </button>
            )}
          </div>
        </td>
      )

    // Mes con rubros de gasto: se muestra el saldo
    if (nr) {
      const e2 = ejec(p, m)
      const sal = a - e2
      const cls = sal < -0.009 ? 'ex' : sal <= 0.009 ? 'pg' : 'rb'
      const main = sal < -0.009 ? '-' + fmtC(Math.abs(sal)) : sal <= 0.009 ? '$0' : fmtC(sal)
      const ttl = `${nr} RUBROS · ASIGNADO ${fmt0(a)} · GASTADO ${fmt0(e2)} · SALDO ${fmt0(sal)}`
      const sub = <i className="sub">DE {fmt0(a)}</i>
      return (
        <td key={m} className={'cd ' + cls}>
          <div className="cw" title={ttl}>
            {ro ? (
              <>
                <span className="nb">{nr}</span>
                <span className="cell">
                  {main}
                  {sub}
                </span>
              </>
            ) : (
              <>
                <button className="nb" onClick={() => abrirDet(p.id, m)}>
                  {nr}
                </button>
                <button className="cell" onClick={() => abrirDet(p.id, m)}>
                  {main}
                  {sub}
                </button>
              </>
            )}
          </div>
        </td>
      )
    }

    // Mes programado: pagado / pendiente / vencido
    const pg = pag(p, m)
    const vn = venc(p, m, cfg.anio)
    return (
      <td key={m} className={'cd ' + (pg ? 'pg' : vn ? 'vn' : '')}>
        <div className="cw">
          {ro ? (
            <span className="ck" title={pg ? 'PAGADO' : vn ? 'VENCIDO' : 'PENDIENTE'}>
              {pg ? '✓' : ''}
            </span>
          ) : (
            <button className="ck" title="MARCAR / QUITAR PAGO DEL MES COMPLETO" aria-pressed={pg} onClick={() => acc.toggleCelda(p.id, m)}>
              ✓
            </button>
          )}
          {ro ? (
            <span className="cell">{fmtC(a)}</span>
          ) : (
            <button className="cell" title="CLIC PARA EDITAR EL MONTO ASIGNADO" onClick={() => setEd({ id: p.id, m })}>
              {fmtC(a)}
            </button>
          )}
        </div>
      </td>
    )
  }

  const sm = serieMes(ps)
  return (
    <Card>
      {cabecera}
      <Tw>
        <table className="mx">
          <thead>
            <tr>
              <th className="px">PROYECTO</th>
              <th className="tf">TOTAL FIJO</th>
              {MS.map((lb, i) => (
                <th key={lb}>
                  <div className="flex flex-col items-end gap-[3px]">
                    <span>{lb}</span>
                    {!ro && (
                      <button className="mb" title="MARCAR TODO EL MES COMO PAGADO" onClick={() => acc.pagarColumna(e, i + 1)}>
                        PAGAR
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="border-l border-line">PAGADO</th>
              <th>SALDO</th>
              <th>AVANCE</th>
            </tr>
          </thead>
          <tbody>
            {ps.map((p) => {
              const f = fijo(p)
              const pr = sumMeses(p)
              const g = pagP(p)
              const editTot = ed && 'total' in ed && ed.id === p.id
              return (
                <tr key={p.id}>
                  <td className="px">
                    <span className="flex items-center gap-[7px] text-[10.5px] font-semibold tracking-[.07em] uppercase">
                      {p.nombre}
                      {Math.abs(pr - f) >= 1 && <Dif title={`PROGRAMADO ${fmt0(pr)} DE UN TOTAL DE ${fmt0(f)}`} />}
                      {!ro && (
                        <span className="rowact">
                          <Ib title="ABRIR DETALLE DE GASTOS" onClick={() => abrirDet(p.id)}>⊞</Ib>
                          <Ib title="MARCAR TODO PAGADO" onClick={() => acc.pagarFila(p.id)}>✓</Ib>
                          <Ib title="EDITAR" onClick={() => mod.editarProyecto(p.id)}>✎</Ib>
                          <Ib title="ELIMINAR" onClick={() => mod.eliminarProyecto(p.id)}>✕</Ib>
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="tf">
                    {editTot ? (
                      <div className="cw">
                        <EnLinea
                          valor={f}
                          onCancel={() => setEd(null)}
                          onFin={(v) => {
                            acc.setTotal(p.id, v)
                            setEd(null)
                          }}
                        />
                      </div>
                    ) : ro ? (
                      <span className="cell tot">{fmtC(f)}</span>
                    ) : (
                      <button className="cell tot" title="CLIC PARA EDITAR EL TOTAL FIJO" onClick={() => setEd({ id: p.id, total: true })}>
                        {fmtC(f)}
                      </button>
                    )}
                  </td>
                  {MESES.map((m) => celda(p, m))}
                  <td className="n border-l border-line font-bold" style={{ color: C.rey }}>
                    {fmtC(g)}
                  </td>
                  <td className="n">{fmtC(f - g)}</td>
                  <td className="n">
                    <Pct a={pct(g, f)} />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="px">PROGRAMADO MES</td>
              <td className="tf">{fmt0(F)}</td>
              {sm.map((d) => (
                <td key={d.m}>{d.t ? fmt0(d.t) : '–'}</td>
              ))}
              <td className="border-l border-line">{fmt0(G)}</td>
              <td>{fmt0(F - G)}</td>
              <td>{pct(G, F)}%</td>
            </tr>
            <tr className="text-rey">
              <td className="px !text-rey">PAGADO MES</td>
              <td className="tf">{fmt0(G)}</td>
              {sm.map((d) => (
                <td key={d.m}>{d.g ? fmt0(d.g) : '–'}</td>
              ))}
              <td colSpan={3} />
            </tr>
            <tr className="gt">
              <td className="px !text-rey">SALDO SOBRE EL TOTAL</td>
              <td className="tf !bg-tint">{fmt0(F - G)}</td>
              {sm.map((d) => (
                <td key={d.m}>{d.p ? fmt0(d.p) : '–'}</td>
              ))}
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </Tw>
    </Card>
  )
}
