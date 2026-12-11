/* Gráficos SVG del dashboard. */
import { useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { C, MS, MSL } from '../lib/const'
import type { PuntoMes } from '../lib/calc'
import { fmt0, fmtK, pct } from '../lib/format'

const AX = 'fill-mut2 text-[8.5px] tracking-[.09em] uppercase'
const VL = 'fill-mut text-[8.5px] font-semibold'
const GL = 'stroke-line2'
const SVG = 'block h-auto w-full overflow-visible font-sans tabular-nums'

/* ---------- Tooltip ---------- */
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; c: ReactNode } | null>(null)
  const show = (e: MouseEvent, c: ReactNode) => setTip({ x: e.clientX, y: e.clientY, c })
  const hide = () => setTip(null)
  const node =
    tip &&
    createPortal(
      <div
        className="pointer-events-none fixed z-[120] max-w-[230px] rounded-ui border border-line bg-white px-[11px] py-[9px] text-[10px] shadow-pop"
        style={{
          left: tip.x + 14 + 230 > window.innerWidth - 10 ? tip.x - 14 : tip.x + 14,
          top: Math.max(8, tip.y - 10),
          transform:
            (tip.x + 14 + 230 > window.innerWidth - 10 ? 'translateX(-100%) ' : '') +
            (tip.y > window.innerHeight - 130 ? 'translateY(-100%)' : ''),
        }}
      >
        {tip.c}
      </div>,
      document.body,
    )
  return { node, show, hide }
}
const TipT = ({ children }: { children: ReactNode }) => (
  <div className="mb-1.5 text-[8.5px] font-semibold tracking-[.12em] text-mut2 uppercase">{children}</div>
)
function TipR({ color, k, v, total }: { color?: string; k: string; v: string; total?: boolean }) {
  return (
    <div className={'mt-[3px] flex items-center justify-between gap-4' + (total ? ' mt-1.5 border-t border-line pt-[5px]' : '')}>
      <span className="inline-flex items-center gap-[5px] text-[9px] tracking-[.05em] text-mut uppercase">
        {color && <i className="inline-block size-2 rounded-[2px]" style={{ background: color }} />}
        {k}
      </span>
      <b className="font-semibold">{v}</b>
    </div>
  )
}

function yTicks(max: number): number[] {
  if (max <= 0) return [0]
  const p = Math.pow(10, Math.floor(Math.log10(max)))
  let s = p
  if (max / p > 5) s = p * 2
  else if (max / p > 2) s = p
  else s = p / 2
  const o: number[] = []
  for (let v = 0; v <= max * 1.001; v += s) o.push(v)
  if (o[o.length - 1] < max) o.push(o[o.length - 1] + s)
  return o
}
function Rejilla({ tk, top, L, R, T, W, ph }: { tk: number[]; top: number; L: number; R: number; T: number; W: number; ph: number }) {
  return (
    <>
      {tk.map((v) => {
        const y = T + ph - (v / top) * ph
        return (
          <g key={v}>
            <line className={GL} x1={L} y1={y} x2={W - R} y2={y} />
            <text className={AX} x={L - 9} y={y + 3} textAnchor="end">
              {fmtK(v)}
            </text>
          </g>
        )
      })}
    </>
  )
}

/* ---------- Flujo mensual: pagado vs programado ---------- */
export function ChartMes({ serie, desde, hasta, anio }: { serie: PuntoMes[]; desde: number; hasta: number; anio: number }) {
  const tip = useTip()
  const W = 780, H = 250, L = 56, R = 12, T = 18, B = 30
  const pw = W - L - R, ph = H - T - B
  const max = Math.max(1, ...serie.map((d) => d.t))
  const tk = yTicks(max)
  const top = tk[tk.length - 1]
  const bw = Math.min(34, (pw / 12) * 0.62)
  const step = pw / 12
  const mx = serie.reduce((a, b) => (b.t > a.t ? b : a), serie[0])
  return (
    <>
      <svg className={SVG} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Flujo mensual: pagado y programado">
        <Rejilla tk={tk} top={top} L={L} R={R} T={T} W={W} ph={ph} />
        {serie.map((d) => {
          const x = L + step * (d.m - 1) + (step - bw) / 2
          const hT = (d.t / top) * ph
          const hG = (d.g / top) * ph
          const hP = Math.max(0, hT - hG - (d.g > 0 && d.p > 0 ? 2 : 0))
          const dim = d.m >= desde && d.m <= hasta ? 1 : 0.22
          return (
            <g key={d.m}>
              <g opacity={dim}>
                {hP > 0 && <rect x={x} y={T + ph - hT} width={bw} height={hP} rx={2} fill={C.pend} />}
                {hG > 0 && <rect x={x} y={T + ph - hG} width={bw} height={hG} rx={2} fill={C.chart} />}
                {d.t > 0 && d.m === mx.m && (
                  <text className={VL} x={x + bw / 2} y={T + ph - hT - 6} textAnchor="middle">
                    {fmtK(d.t)}
                  </text>
                )}
              </g>
              <text className={AX} x={L + step * (d.m - 1) + step / 2} y={H - 10} textAnchor="middle" opacity={dim}>
                {MS[d.m - 1]}
              </text>
              <rect
                className="cursor-pointer fill-transparent hover:fill-rey/5"
                x={L + step * (d.m - 1)} y={T} width={step} height={ph}
                onMouseMove={(e) =>
                  tip.show(
                    e,
                    <>
                      <TipT>{MSL[d.m - 1]} {anio}</TipT>
                      <TipR color={C.chart} k="PAGADO" v={fmt0(d.g)} />
                      <TipR color={C.pend} k="PENDIENTE" v={fmt0(d.p)} />
                      <TipR k="TOTAL" v={fmt0(d.t)} total />
                    </>,
                  )
                }
                onMouseLeave={tip.hide}
              />
            </g>
          )
        })}
        <line x1={L} y1={T + ph} x2={W - R} y2={T + ph} stroke="#D8DEE9" />
      </svg>
      {tip.node}
    </>
  )
}

/* ---------- Distribución por proyecto ---------- */
export interface FilaProy {
  id: string
  n: string
  t: number
  g: number
}
export function ChartProy({ rows }: { rows: FilaProy[] }) {
  const tip = useTip()
  const rh = 24, W = 780, L = 168, R = 14
  const H = Math.max(60, rows.length * rh + 10)
  const max = Math.max(1, ...rows.map((r) => r.t))
  const pw = W - L - R - 44
  return (
    <>
      <svg className={SVG} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Distribución por proyecto">
        {rows.map((r, i) => {
          const y = i * rh + 5
          const w = (r.t / max) * pw
          const wg = (r.g / max) * pw
          return (
            <g key={r.id}>
              <text className={AX} x={L - 10} y={y + 13} textAnchor="end" style={{ fill: '#344054' }}>
                {r.n}
              </text>
              <rect x={L} y={y} width={Math.max(1, w)} height={14} rx={2} fill={C.pend} />
              {wg > 0 && <rect x={L} y={y} width={Math.max(1, wg)} height={14} rx={2} fill={C.chart} />}
              <text className={VL} x={L + w + 7} y={y + 11}>
                {fmtK(r.t)}
              </text>
              <rect
                className="cursor-pointer fill-transparent hover:fill-rey/5"
                x={0} y={y - 5} width={W} height={rh}
                onMouseMove={(e) =>
                  tip.show(
                    e,
                    <>
                      <TipT>{r.n}</TipT>
                      <TipR k="COMPROMETIDO" v={fmt0(r.t)} />
                      <TipR k="PAGADO" v={fmt0(r.g)} />
                      <TipR k="AVANCE" v={pct(r.g, r.t) + '%'} />
                    </>,
                  )
                }
                onMouseLeave={tip.hide}
              />
            </g>
          )
        })}
      </svg>
      {tip.node}
    </>
  )
}

/* ---------- Comparativo entre empresas ---------- */
export function ChartComp({ a, b, na, nb, desde, hasta }: { a: PuntoMes[]; b: PuntoMes[]; na: string; nb: string; desde: number; hasta: number }) {
  const tip = useTip()
  const W = 780, H = 230, L = 56, R = 12, T = 16, B = 30
  const pw = W - L - R, ph = H - T - B
  const max = Math.max(1, ...a.map((d) => d.t), ...b.map((d) => d.t))
  const tk = yTicks(max)
  const top = tk[tk.length - 1]
  const step = pw / 12
  const bw = Math.min(13, step * 0.3)
  return (
    <>
      <svg className={SVG} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Comparativo entre empresas">
        <Rejilla tk={tk} top={top} L={L} R={R} T={T} W={W} ph={ph} />
        {MS.map((lb, i) => {
          const x0 = L + step * i + step / 2
          const dim = i + 1 >= desde && i + 1 <= hasta ? 1 : 0.22
          const h1 = (a[i].t / top) * ph
          const h2 = (b[i].t / top) * ph
          return (
            <g key={lb}>
              <g opacity={dim}>
                {h1 > 0 && <rect x={x0 - bw - 1} y={T + ph - h1} width={bw} height={h1} rx={2} fill={C.chart} />}
                {h2 > 0 && <rect x={x0 + 1} y={T + ph - h2} width={bw} height={h2} rx={2} fill={C.oro} />}
              </g>
              <text className={AX} x={x0} y={H - 10} textAnchor="middle" opacity={dim}>
                {lb}
              </text>
              <rect
                className="cursor-pointer fill-transparent hover:fill-rey/5"
                x={L + step * i} y={T} width={step} height={ph}
                onMouseMove={(e) =>
                  tip.show(
                    e,
                    <>
                      <TipT>{MSL[i]}</TipT>
                      <TipR color={C.chart} k={na} v={fmt0(a[i].t)} />
                      <TipR color={C.oro} k={nb} v={fmt0(b[i].t)} />
                    </>,
                  )
                }
                onMouseLeave={tip.hide}
              />
            </g>
          )
        })}
      </svg>
      {tip.node}
    </>
  )
}

/* ---------- Acumulado del ejercicio ---------- */
export function ChartAcum({ serie }: { serie: PuntoMes[] }) {
  const tip = useTip()
  const W = 780, H = 210, L = 56, R = 84, T = 16, B = 30
  const pw = W - L - R, ph = H - T - B
  let at = 0
  let ag = 0
  const A: number[] = []
  const G: number[] = []
  serie.forEach((d) => {
    at += d.t
    ag += d.g
    A.push(at)
    G.push(ag)
  })
  const max = Math.max(1, at)
  const tk = yTicks(max)
  const top = tk[tk.length - 1]
  const step = pw / 11
  const px = (i: number) => L + step * i
  const py = (v: number) => T + ph - (v / top) * ph
  const ln = (arr: number[]) => arr.map((v, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(v).toFixed(1)).join(' ')
  // Si las dos líneas terminan juntas, se separan las etiquetas.
  const yA = py(A[11]) + 3
  const yG = Math.abs(py(G[11]) - py(A[11])) < 11 ? yA + 11 : py(G[11]) + 3
  return (
    <>
      <svg className={SVG} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Acumulado del ejercicio">
        <Rejilla tk={tk} top={top} L={L} R={R} T={T} W={W} ph={ph} />
        <path d={ln(A)} fill="none" stroke={C.pend} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={ln(G)} fill="none" stroke={C.chart} strokeWidth={2} strokeLinejoin="round" />
        <text className={VL} x={px(11) + 7} y={yA}>COMPROMETIDO</text>
        <text className={VL} x={px(11) + 7} y={yG} style={{ fill: C.chart }}>PAGADO</text>
        {MS.map((lb, i) => (
          <g key={lb}>
            <circle cx={px(i)} cy={py(G[i])} r={3} fill="#fff" stroke={C.chart} strokeWidth={2} />
            <text className={AX} x={px(i)} y={H - 10} textAnchor="middle">
              {lb}
            </text>
            <rect
              className="cursor-pointer fill-transparent hover:fill-rey/5"
              x={px(i) - step / 2} y={T} width={step} height={ph}
              onMouseMove={(e) =>
                tip.show(
                  e,
                  <>
                    <TipT>ACUMULADO A {MSL[i]}</TipT>
                    <TipR k="COMPROMETIDO" v={fmt0(A[i])} />
                    <TipR k="PAGADO" v={fmt0(G[i])} />
                  </>,
                )
              }
              onMouseLeave={tip.hide}
            />
          </g>
        ))}
      </svg>
      {tip.node}
    </>
  )
}
