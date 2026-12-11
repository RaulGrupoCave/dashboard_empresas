/* Piezas básicas de la interfaz. */
import { useEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { useApp } from '../store'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Botones ---------- */
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  pri?: boolean
  sm?: boolean
}
export function Btn({ pri, sm, className, type = 'button', ...p }: BtnProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-ui border font-semibold whitespace-nowrap uppercase transition-colors disabled:pointer-events-none disabled:opacity-45',
        sm ? 'h-[26px] px-[9px] text-[9px] tracking-[.09em]' : 'h-[30px] px-[11px] text-[9.5px] tracking-[.09em]',
        pri
          ? 'border-rey bg-rey text-white hover:border-rey-d hover:bg-rey-d'
          : 'border-line bg-white text-ink3 hover:border-[#C9D1E2] hover:bg-soft',
        className,
      )}
      {...p}
    />
  )
}

export function Chip({ on, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'h-[26px] rounded-full border px-2.5 text-[9px] font-semibold tracking-[.08em] uppercase',
        on ? 'border-rey bg-rey text-white' : 'border-line bg-white text-mut hover:border-[#C9D1E2]',
        className,
      )}
      {...p}
    />
  )
}

/** Botón cuadrado de icono (acciones de fila). */
export function Ib({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex size-5 items-center justify-center rounded-[2px] border border-line bg-white text-[9px] text-mut hover:border-rey-c hover:bg-tint hover:text-rey',
        className,
      )}
      {...p}
    />
  )
}

export function Lnk({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx('border-b border-transparent text-left text-[10.5px] font-semibold tracking-[.05em] text-rey hover:border-rey', className)}
      {...p}
    />
  )
}

/* ---------- Campos ---------- */
/** Campo compacto de las barras de filtro. */
export const fld =
  'h-7 min-w-0 rounded-ui border border-line bg-white px-[7px] text-[10px] font-medium tracking-[.05em] uppercase text-ink focus:border-rey-c focus:outline-none focus:ring-2 focus:ring-tint'
/** Campo de formulario. */
export const inp =
  'h-[33px] w-full rounded-ui border border-line bg-white px-2.5 text-[11px] tracking-[.04em] uppercase focus:border-rey-c focus:outline-none focus:ring-2 focus:ring-tint'

export function Fg({ label, children, className }: { label: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <label className={cx('mb-[13px] block', className)}>
      <span className="lbl mb-[5px] block tracking-[.13em]">{label}</span>
      {children}
    </label>
  )
}
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('mt-1 text-[9px] leading-[1.6] tracking-[.05em] text-mut2', className)}>{children}</p>
}

/* ---------- Contenedores ---------- */
export function Bar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-ui border border-line bg-soft px-[13px] py-[11px]">
      {children}
    </div>
  )
}
export const Sep = () => <span className="h-5 w-px bg-line" />

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx('mb-3 overflow-hidden rounded-ui border border-line bg-white shadow-card', className)}>{children}</section>
  )
}
export function CardHead({ titulo, hint, children }: { titulo: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2.5 border-b border-line2 px-3.5 py-3">
      <h3 className="text-[10px] font-semibold tracking-[.11em] uppercase">{titulo}</h3>
      {hint != null && <span className="text-[8.5px] tracking-[.1em] text-mut2 uppercase">{hint}</span>}
      {children}
    </div>
  )
}
export const Grid2 = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-1 gap-3 min-[1081px]:grid-cols-2">{children}</div>
)
export const Tw = ({ children }: { children: ReactNode }) => <div className="max-w-full overflow-auto">{children}</div>

export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('px-5 py-[46px] text-center', className)}>
      <div className="text-[10px] tracking-[.1em] text-mut2 uppercase">{children}</div>
    </div>
  )
}

/* ---------- Indicadores ---------- */
export function Kpis({ children }: { children: ReactNode }) {
  return <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-2.5">{children}</div>
}
export function Kpi({ k, v, s, tono, bar }: { k: string; v: string; s: string; tono?: 'ac' | 'al' | ''; bar?: number }) {
  return (
    <div
      className={cx(
        'rounded-ui border px-3.5 py-[13px] shadow-card',
        tono === 'ac' ? 'border-[#C8D4F2] bg-linear-to-b from-[#F9FBFF] to-white' : 'border-line bg-white',
      )}
    >
      <div className="lbl">{k}</div>
      <div
        className={cx(
          'mt-[9px] text-[21px] font-semibold tracking-[-.02em]',
          tono === 'ac' ? 'text-rey' : tono === 'al' ? 'text-bad' : 'text-ink',
        )}
      >
        {v}
      </div>
      {bar != null && <Mini pct={bar} className="mt-[9px]" />}
      <div className="mt-[5px] text-[9px] tracking-[.06em] text-mut uppercase">{s}</div>
    </div>
  )
}
export function Mini({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cx('h-1 overflow-hidden rounded-full bg-line2', className)}>
      <i className="block h-full rounded-full bg-rey-c" style={{ width: Math.max(0, Math.min(100, pct)) + '%' }} />
    </div>
  )
}
/** Porcentaje con barrita, para la columna AVANCE. */
export function Pct({ a }: { a: number }) {
  return (
    <span className="inline-flex items-center justify-end gap-1.5">
      <i className="h-1 w-[30px] flex-none overflow-hidden rounded-full bg-line2">
        <b className="block h-full bg-rey-c" style={{ width: Math.max(0, Math.min(100, a)) + '%' }} />
      </i>
      {a}%
    </span>
  )
}

export function Lg({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3.5">{children}</div>
}
export function LgItem({ color, children, style }: { color?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[8.5px] font-medium tracking-[.1em] text-mut uppercase">
      {(color || style) && <i className="inline-block size-[9px] rounded-[2px]" style={{ background: color, ...style }} />}
      {children}
    </span>
  )
}
export const Mtag = ({ children }: { children: ReactNode }) => (
  <span className="inline-block rounded-[2px] border border-[#D8E1F6] bg-tint px-1.5 py-0.5 text-[8.5px] font-bold tracking-[.11em] text-rey">
    {children}
  </span>
)
/** Aviso de que el calendario no cuadra con el total fijo. */
export const Dif = ({ title }: { title: string }) => (
  <em
    title={title}
    className="rounded-[2px] border border-[#E8D4AE] bg-[#FBF3E4] px-1 py-px text-[8px] font-bold tracking-[.06em] text-[#8A5A12] not-italic"
  >
    ≠
  </em>
)

/* ---------- Modal ---------- */
export function Modal({
  titulo,
  okLabel = 'GUARDAR',
  onOk,
  children,
}: {
  titulo: string
  okLabel?: string
  /** Devuelva false para mantener el modal abierto. */
  onOk: () => boolean | void
  children: ReactNode
}) {
  const { cerrarModal } = useApp()
  const caja = useRef<HTMLDivElement>(null)
  const ok = () => {
    if (onOk() !== false) cerrarModal()
  }

  useEffect(() => {
    const f = caja.current?.querySelector<HTMLInputElement | HTMLSelectElement>('input,select')
    if (f) {
      f.focus()
      if (f instanceof HTMLInputElement) f.select()
    } else caja.current?.querySelector<HTMLButtonElement>('[data-ok]')?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrarModal()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(16,24,40,.42)] p-[18px]"
      onMouseDown={(e) => e.target === e.currentTarget && cerrarModal()}
    >
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="max-h-[90vh] w-full max-w-[470px] overflow-auto rounded-[4px] bg-white shadow-modal"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
            e.preventDefault()
            ok()
          }
        }}
      >
        <header className="flex items-center justify-between border-b border-line px-[18px] py-[15px]">
          <h4 className="text-[10.5px] font-bold tracking-[.12em] text-rey uppercase">{titulo}</h4>
          <Ib onClick={cerrarModal} aria-label="CERRAR">
            ✕
          </Ib>
        </header>
        <div className="p-[18px]">{children}</div>
        <footer className="flex justify-end gap-2 border-t border-line bg-soft px-[18px] py-[13px]">
          <Btn onClick={cerrarModal}>CANCELAR</Btn>
          <Btn pri data-ok onClick={ok}>
            {okLabel}
          </Btn>
        </footer>
      </div>
    </div>
  )
}

/* ---------- Aviso inferior (toast) ---------- */
export function Toast() {
  const { aviso, cerrarAviso } = useApp()
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(cerrarAviso, aviso.undo ? 5200 : 2400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aviso?.id])
  return (
    <div
      role="status"
      className={cx(
        'pointer-events-none fixed bottom-5 left-1/2 z-[300] flex -translate-x-1/2 items-center gap-2.5 rounded-[4px] bg-ink px-4 py-2.5 text-[9.5px] font-semibold tracking-[.1em] text-white uppercase shadow-[0_10px_30px_rgba(16,24,40,.3)] transition-all duration-200',
        aviso ? 'translate-y-0 opacity-100' : 'translate-y-3.5 opacity-0',
      )}
    >
      <span>{aviso?.msg}</span>
      {aviso?.undo && (
        <button
          type="button"
          className="pointer-events-auto text-[9.5px] font-bold tracking-[.1em] text-[#8FB0FF] uppercase"
          onClick={() => {
            aviso.undo?.()
            // si deshacer no muestra su propio aviso, se cierra este
          }}
        >
          DESHACER
        </button>
      )}
    </div>
  )
}
