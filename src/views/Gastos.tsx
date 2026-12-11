import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Gasto, Proyecto } from '../../shared/tipos'
import { useApp } from '../store'
import { useAcciones } from '../lib/acciones'
import { C, MESES, MSL } from '../lib/const'
import { ejecG, gastos, mto, sumEmp, sumMeses } from '../lib/calc'
import { fechaMes, fmt, fmt0, hoy, nuevoId } from '../lib/format'
import { Bar, Btn, Card, CardHead, Chip, Empty, Fg, fld, Grid2, Ib, inp, Kpi, Kpis, Lnk, Mtag, Sep, Tw } from '../components/ui'

/** Registro de gastos de una empresa. */
export function Gastos({ e }: { e: number }) {
  const { cfg, porEmp, nomEmp, proys, abrirDet, toast } = useApp()
  const acc = useAcciones()
  const nom = nomEmp(e)
  const ps = porEmp(e)

  /* filtros */
  const [fil, setFil] = useState(0)
  const [fp, setFp] = useState('')
  const [busca, setBusca] = useState('')
  const q = busca.trim().toUpperCase()

  /* formulario de alta */
  const [fM, setFM] = useState(hoy.getMonth() + 1)
  const [fProy, setFProy] = useState('')
  const [fFecha, setFFecha] = useState(() => fechaMes(cfg.anio, hoy.getMonth() + 1))
  const [fD, setFD] = useState('')
  const [fPr, setFPr] = useState('')
  const [fV, setFV] = useState('')
  const refD = useRef<HTMLInputElement>(null)
  const refV = useRef<HTMLInputElement>(null)
  const proyAlta = proys[fProy]?.empresa === e ? fProy : fp || ps[0]?.id || ''

  const all: { m: number; p: Proyecto; x: Gasto }[] = []
  ps.forEach((p) => MESES.forEach((m) => gastos(p, m).forEach((x) => all.push({ m, p, x }))))
  const rows = all
    .filter(
      (r) =>
        (!fil || fil === r.m) &&
        (!fp || fp === r.p.id) &&
        (!q || String(r.x.d || '').toUpperCase().includes(q) || String(r.x.pr || '').toUpperCase().includes(q)),
    )
    .sort((a, b) => a.m - b.m || String(a.p.nombre).localeCompare(String(b.p.nombre)))
  const tt = rows.reduce((s, r) => s + (Number(r.x.v) || 0), 0)
  const gTot = all.reduce((s, r) => s + (Number(r.x.v) || 0), 0)
  let asig = 0
  ps.forEach((p) => MESES.forEach((m) => {
    if ((!fil || fil === m) && (!fp || fp === p.id)) asig += mto(p, m)
  }))
  const conG = new Set(all.map((r) => r.p.id)).size

  const registrar = () => {
    const val = Number(fV) || 0
    const des = fD.trim().toUpperCase()
    if (!proyAlta) return toast('SELECCIONE EL PROYECTO')
    if (!des) {
      toast('INGRESE EL RUBRO')
      return refD.current?.focus()
    }
    if (val <= 0) {
      toast('INGRESE EL MONTO DEL RUBRO')
      return refV.current?.focus()
    }
    acc.addGasto(proyAlta, fM, { id: nuevoId(), d: des, pr: fPr.trim().toUpperCase(), v: val, fe: fFecha })
    toast('GASTO EN ' + MSL[fM - 1] + ' · ' + (proys[proyAlta]?.nombre || '') + ' · ' + fmt0(val))
    setFD('')
    setFPr('')
    setFV('')
    refD.current?.focus()
  }
  const enter = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter') {
      ev.preventDefault()
      registrar()
    }
  }

  return (
    <>
      <Bar>
        <span className="lbl">FILTRAR</span>
        <select className={fld} aria-label="MES" value={fil} onChange={(ev) => setFil(Number(ev.target.value))}>
          <option value={0}>TODO EL AÑO</option>
          {MSL.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <select className={fld} aria-label="PROYECTO" value={fp} onChange={(ev) => setFp(ev.target.value)}>
          <option value="">TODOS LOS PROYECTOS</option>
          {ps.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </select>
        <input className={fld + ' w-[180px]'} aria-label="BUSCAR" placeholder="RUBRO O PROVEEDOR" value={busca} onChange={(ev) => setBusca(ev.target.value)} />
        {(fil || fp || q) && (
          <Chip
            on
            onClick={() => {
              setFil(0)
              setFp('')
              setBusca('')
            }}
          >
            LIMPIAR FILTROS
          </Chip>
        )}
        <Sep />
        <span className="lbl">
          {nom} · {rows.length} RUBROS
        </span>
      </Bar>

      <Kpis>
        <Kpi k="GASTO REGISTRADO" v={fmt0(tt)} s={(fil ? MSL[fil - 1] : 'AÑO COMPLETO') + (fp ? ' · FILTRADO' : '')} tono="ac" />
        <Kpi k="ASIGNADO AL PERIODO" v={fmt0(asig)} s="PRESUPUESTO DEL CALENDARIO" />
        <Kpi k="SALDO DISPONIBLE" v={fmt0(asig - tt)} s={asig - tt < 0 ? 'EXCEDE LO ASIGNADO' : 'POR GASTAR'} tono={asig - tt < 0 ? 'al' : ''} />
        <Kpi k="RUBROS REGISTRADOS" v={String(rows.length)} s={'EN TODO ' + nom} />
        <Kpi k="PROYECTOS CON GASTO" v={conG + ' DE ' + ps.length} s="DEL PORTAFOLIO" />
      </Kpis>

      {!ps.length ? (
        <Card>
          <Empty>CREE UN PROYECTO EN ESTA EMPRESA PARA REGISTRAR GASTOS</Empty>
        </Card>
      ) : (
        <>
          <Card>
            <CardHead titulo={'REGISTRAR NUEVO GASTO EN ' + nom} hint="EL MONTO SE DESCUENTA DEL MES QUE INDIQUE" />
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] items-end gap-2.5 p-3.5">
              <Fg label="MES QUE AFECTA" className="!mb-0">
                <select
                  className={inp} value={fM}
                  onChange={(ev) => {
                    setFM(Number(ev.target.value))
                    setFFecha(fechaMes(cfg.anio, Number(ev.target.value)))
                  }}
                >
                  {MSL.map((m, i) => (
                    <option key={m} value={i + 1}>{m}</option>
                  ))}
                </select>
              </Fg>
              <Fg label="PROYECTO" className="!mb-0">
                <select className={inp} value={proyAlta} onChange={(ev) => setFProy(ev.target.value)}>
                  {ps.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </Fg>
              <Fg label="FECHA DEL COMPROBANTE" className="!mb-0">
                <input className={inp} type="date" value={fFecha} onChange={(ev) => setFFecha(ev.target.value)} onKeyDown={enter} />
              </Fg>
              <Fg label="RUBRO / CONCEPTO" className="!mb-0 min-[700px]:col-span-2">
                <input ref={refD} className={inp} placeholder="EJ. ALQUILER DE CARPAS" value={fD} onChange={(ev) => setFD(ev.target.value)} onKeyDown={enter} />
              </Fg>
              <Fg label="PROVEEDOR" className="!mb-0">
                <input className={inp} placeholder="OPCIONAL" value={fPr} onChange={(ev) => setFPr(ev.target.value)} onKeyDown={enter} />
              </Fg>
              <Fg label="MONTO (USD)" className="!mb-0">
                <input ref={refV} className={inp} type="number" step="0.01" placeholder="0.00" value={fV} onChange={(ev) => setFV(ev.target.value)} onKeyDown={enter} />
              </Fg>
              <Btn pri className="h-[33px] w-full" onClick={registrar}>
                REGISTRAR GASTO
              </Btn>
            </div>
          </Card>

          <Card>
            <CardHead titulo="GASTOS REGISTRADOS" hint={(fil ? MSL[fil - 1] : 'TODO EL AÑO') + ' · TOTAL ' + fmt0(tt)} />
            <Tw>
              <table className="gx">
                <thead>
                  <tr>
                    <th className="w-[118px]">MES QUE AFECTA</th>
                    <th className="w-[200px]">PROYECTO</th>
                    <th className="w-[110px]">FECHA</th>
                    <th>RUBRO / CONCEPTO</th>
                    <th className="w-[170px]">PROVEEDOR</th>
                    <th className="r w-[120px]">MONTO</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {!rows.length && (
                    <tr>
                      <td colSpan={7}>
                        <Empty className="!py-[30px]">SIN GASTOS REGISTRADOS CON ESTOS FILTROS</Empty>
                      </td>
                    </tr>
                  )}
                  {rows.map((r) => (
                    <tr key={r.p.id + r.m + r.x.id}>
                      <td>
                        <Mtag>{MSL[r.m - 1]}</Mtag>
                      </td>
                      <td>
                        <Lnk onClick={() => abrirDet(r.p.id, r.m)}>{r.p.nombre}</Lnk>
                      </td>
                      <td className="text-mut">{r.x.fe}</td>
                      <td className="font-semibold tracking-[.04em]">{r.x.d}</td>
                      <td className="text-mut">{r.x.pr}</td>
                      <td className="r font-semibold">{fmt(Number(r.x.v) || 0)}</td>
                      <td className="text-center">
                        <Ib title="ELIMINAR" onClick={() => acc.delGasto(r.p.id, r.m, r.x.id)}>✕</Ib>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5}>
                      TOTAL {fil ? MSL[fil - 1] : 'DEL AÑO'} · {rows.length} RUBROS
                    </td>
                    <td className="r">{fmt(tt)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </Tw>
          </Card>

          <Grid2>
            <Card>
              <CardHead titulo="GASTO POR MES" hint="ASIGNADO VS GASTADO" />
              <Tw>
                <table className="gx">
                  <thead>
                    <tr>
                      <th>MES</th>
                      <th className="r">ASIGNADO</th>
                      <th className="r">GASTADO</th>
                      <th className="r">SALDO</th>
                      <th className="r">RUBROS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MESES.map((m) => {
                      let aa = 0, ee = 0, nn = 0
                      ps.forEach((p) => {
                        aa += mto(p, m)
                        ee += ejecG(p, m)
                        nn += gastos(p, m).length
                      })
                      return (
                        <tr key={m} className={fil === m ? 'bg-tint' : ''}>
                          <td className="font-semibold tracking-[.08em]">{MSL[m - 1]}</td>
                          <td className="r">{aa ? fmt0(aa) : '–'}</td>
                          <td className={'r ' + (ee ? 'font-semibold text-rey' : 'text-mut2')}>{ee ? fmt0(ee) : '–'}</td>
                          <td className="r" style={{ color: aa - ee < 0 ? C.bad : '#344054' }}>{aa || nn ? fmt0(aa - ee) : '–'}</td>
                          <td className="r">{nn || '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>TOTAL AÑO</td>
                      <td className="r">{fmt0(sumEmp(ps))}</td>
                      <td className="r">{fmt0(gTot)}</td>
                      <td className="r">{fmt0(sumEmp(ps) - gTot)}</td>
                      <td className="r">{all.length}</td>
                    </tr>
                  </tfoot>
                </table>
              </Tw>
            </Card>
            <Card>
              <CardHead titulo="GASTO POR PROYECTO" hint={'EJERCICIO ' + cfg.anio} />
              <Tw>
                <table className="gx">
                  <thead>
                    <tr>
                      <th>PROYECTO</th>
                      <th className="r">ASIGNADO</th>
                      <th className="r">GASTADO</th>
                      <th className="r">SALDO</th>
                      <th className="r">RUBROS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ps.map((p) => {
                      let ee = 0, nn = 0
                      MESES.forEach((m) => {
                        ee += ejecG(p, m)
                        nn += gastos(p, m).length
                      })
                      const aa = sumMeses(p)
                      return (
                        <tr key={p.id}>
                          <td>
                            <Lnk onClick={() => abrirDet(p.id)}>{p.nombre}</Lnk>
                          </td>
                          <td className="r">{fmt0(aa)}</td>
                          <td className={'r ' + (ee ? 'font-semibold text-rey' : 'text-mut2')}>{ee ? fmt0(ee) : '–'}</td>
                          <td className="r" style={{ color: aa - ee < 0 ? C.bad : '#344054' }}>{fmt0(aa - ee)}</td>
                          <td className="r">{nn || '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </Tw>
            </Card>
          </Grid2>
        </>
      )}
    </>
  )
}
