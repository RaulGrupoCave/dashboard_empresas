import { useApp } from '../store'
import { C, MS, MSL } from '../lib/const'
import { fijo, mto, pag, pagP, serieMes, sumMeses, tot, totFijo } from '../lib/calc'
import { fmt0, fmtC, pct } from '../lib/format'
import { ChartAcum, ChartComp, ChartMes, ChartProy } from '../components/charts'
import { MatrizCard } from '../components/MatrizCard'
import { Bar, Card, CardHead, Chip, Dif, Empty, fld, Grid2, Kpi, Kpis, Lg, LgItem, Mini, Pct, Sep, Tw } from '../components/ui'

const RANGOS: [number, number, string][] = [
  [1, 12, 'AÑO'], [1, 3, '1T'], [4, 6, '2T'], [7, 9, '3T'], [10, 12, '4T'], [1, 6, 'SEM 1'], [7, 12, 'SEM 2'],
]

/** sc: 1 o 2 = dashboard de esa empresa · 'A' = consolidado. */
export function Dashboard({ sc }: { sc: 1 | 2 | 'A' }) {
  const { cfg, lista, porEmp, nomEmp, desde: d, hasta: h, setRango } = useApp()
  const ps = sc === 'A' ? lista : porEmp(sc)
  const k = tot(ps, d, h)
  const ka = tot(ps, 1, 12)
  const ser = serieMes(ps)
  const F = totFijo(ps)
  const rango = d === 1 && h === 12 ? 'AÑO COMPLETO' : MS[d - 1] + ' – ' + MS[h - 1]
  const av = pct(ka.g, F)
  const sinProg = F - ka.t
  const pref = (e: number) => (sc === 'A' ? (Number(e) === 1 ? 'E1 · ' : 'E2 · ') : '')

  const rows = ps
    .map((p) => {
      let t = 0
      let g = 0
      for (let m = d; m <= h; m++) {
        const x = mto(p, m)
        if (x) {
          t += x
          if (pag(p, m)) g += x
        }
      }
      return { id: p.id, n: pref(p.empresa) + p.nombre, t, g }
    })
    .filter((r) => r.t > 0)
    .sort((a, b) => b.t - a.t)

  return (
    <>
      <Bar>
        <span className="lbl">PERIODO</span>
        {RANGOS.map(([a, b, l]) => (
          <Chip key={l} on={d === a && h === b} onClick={() => setRango(a, b)}>
            {l}
          </Chip>
        ))}
        <Sep />
        <label className="lbl flex items-center gap-2.5">
          DESDE
          <select className={fld} value={d} onChange={(e) => setRango(Number(e.target.value), Math.max(h, Number(e.target.value)))}>
            {MSL.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </label>
        <label className="lbl flex items-center gap-2.5">
          HASTA
          <select className={fld} value={h} onChange={(e) => setRango(Math.min(d, Number(e.target.value)), Number(e.target.value))}>
            {MSL.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </label>
        <Sep />
        <span className="lbl">
          {rango} · {ps.length} PROYECTOS
        </span>
      </Bar>

      <Kpis>
        <Kpi k="TOTAL CONTRATADO" v={fmt0(F)} s="VALOR FIJO · NO VARÍA" tono="ac" />
        <Kpi k="PAGADO ACUMULADO" v={fmt0(ka.g)} s={av + '% DEL CONTRATO'} bar={av} />
        <Kpi k="SALDO POR PAGAR" v={fmt0(F - ka.g)} s={100 - av + '% PENDIENTE'} />
        <Kpi k={'PROGRAMADO ' + rango} v={fmt0(k.t)} s="DISTRIBUIDO EN EL CALENDARIO" />
        <Kpi k={'PAGADO ' + rango} v={fmt0(k.g)} s={pct(k.g, k.t) + '% DE LO PROGRAMADO'} />
        <Kpi
          k={sinProg >= 0 ? 'SIN PROGRAMAR' : 'EXCEDE EL CONTRATO'}
          v={fmt0(Math.abs(sinProg))}
          s={Math.abs(sinProg) < 1 ? 'CALENDARIO CUADRADO' : 'REVISAR DISTRIBUCIÓN'}
          tono={Math.abs(sinProg) >= 1 ? 'al' : ''}
        />
      </Kpis>

      <Card>
        <CardHead titulo="FLUJO MENSUAL · PAGADO VS PROGRAMADO">
          <Lg>
            <LgItem color={C.chart}>PAGADO</LgItem>
            <LgItem color={C.pend}>PROGRAMADO SIN PAGAR</LgItem>
            <span className="text-[8.5px] font-medium tracking-[.1em] text-mut2 uppercase">FUERA DE RANGO ATENUADO</span>
          </Lg>
        </CardHead>
        <div className="p-3.5">
          <ChartMes serie={ser} desde={d} hasta={h} anio={cfg.anio} />
        </div>
      </Card>

      {sc === 'A' ? (
        <>
          <MatrizCard e={1} ro />
          <MatrizCard e={2} ro />
        </>
      ) : (
        <MatrizCard e={sc} ro />
      )}

      <Grid2>
        <Card>
          <CardHead titulo="DISTRIBUCIÓN POR PROYECTO">
            <Lg>
              <LgItem color={C.chart}>PAGADO</LgItem>
              <LgItem color={C.pend}>PROGRAMADO</LgItem>
            </Lg>
          </CardHead>
          <div className="p-3.5">
            {rows.length ? <ChartProy rows={rows.slice(0, 12)} /> : <Empty>SIN MOVIMIENTOS EN EL RANGO</Empty>}
          </div>
        </Card>
        <Card>
          <CardHead titulo="ACUMULADO DEL EJERCICIO" hint="ENE – DIC" />
          <div className="p-3.5">
            <ChartAcum serie={ser} />
          </div>
        </Card>
      </Grid2>

      {sc === 'A' && (
        <Card>
          <CardHead titulo="COMPARATIVO ENTRE EMPRESAS">
            <Lg>
              <LgItem color={C.chart}>{cfg.e1}</LgItem>
              <LgItem color={C.oro}>{cfg.e2}</LgItem>
            </Lg>
          </CardHead>
          <div className="p-3.5">
            <ChartComp a={serieMes(porEmp(1))} b={serieMes(porEmp(2))} na={cfg.e1} nb={cfg.e2} desde={d} hasta={h} />
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] border-t border-line2">
            {[1, 2].map((e) => {
              const lst = porEmp(e)
              const f = totFijo(lst)
              const g = tot(lst, 1, 12).g
              return (
                <div key={e} className="border-r border-line2 px-3.5 py-3 last:border-r-0">
                  <div className="lbl tracking-[.13em]">{nomEmp(e)}</div>
                  <div className="mt-[5px] text-[14px] font-semibold">{fmt0(f)}</div>
                  <Mini pct={pct(g, f)} className="mt-[9px]" />
                  <div className="lbl mt-1.5 tracking-[.13em]">
                    PAGADO {fmt0(g)} · {pct(g, f)}%
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      <Card>
        <CardHead titulo="RESUMEN POR PROYECTO" hint="TOTAL FIJO VS EJECUTADO" />
        <Tw>
          <table className="mx">
            <thead>
              <tr>
                <th className="px">PROYECTO</th>
                {sc === 'A' && <th className="!text-left">EMPRESA</th>}
                <th>TOTAL FIJO</th>
                <th>PROGRAMADO</th>
                <th>PAGADO</th>
                <th>SALDO</th>
                <th>AVANCE</th>
              </tr>
            </thead>
            <tbody>
              {!ps.length && (
                <tr>
                  <td colSpan={7}>
                    <Empty>SIN PROYECTOS REGISTRADOS</Empty>
                  </td>
                </tr>
              )}
              {ps.map((p) => {
                const f = fijo(p)
                const pr = sumMeses(p)
                const g = pagP(p)
                return (
                  <tr key={p.id}>
                    <td className="px">
                      <span className="flex items-center gap-[7px] text-[10.5px] font-semibold tracking-[.07em] uppercase">
                        {p.nombre}
                        {Math.abs(pr - f) >= 1 && <Dif title="EL CALENDARIO NO CUADRA CON EL TOTAL FIJO" />}
                      </span>
                    </td>
                    {sc === 'A' && <td className="n !text-left text-[9.5px] tracking-[.07em] text-mut">{nomEmp(p.empresa)}</td>}
                    <td className="n font-bold">{fmtC(f)}</td>
                    <td className="n text-mut">{fmtC(pr)}</td>
                    <td className="n font-semibold text-rey">{fmtC(g)}</td>
                    <td className="n">{fmtC(f - g)}</td>
                    <td className="n">
                      <Pct a={pct(g, f)} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="gt">
                <td className="px !text-rey">TOTAL</td>
                {sc === 'A' && <td />}
                <td>{fmtC(F)}</td>
                <td>{fmtC(ka.t)}</td>
                <td>{fmtC(ka.g)}</td>
                <td>{fmtC(F - ka.g)}</td>
                <td>{av}%</td>
              </tr>
            </tfoot>
          </table>
        </Tw>
      </Card>
    </>
  )
}
