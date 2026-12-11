import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Sesion } from '../shared/tipos'
import { api } from './lib/api'
import { bajar, csvFlujo, csvGastosEmpresa, csvGastosProyecto } from './lib/exportar'
import { AppProvider, useApp } from './store'
import type { Vista } from './store'
import { useModales } from './components/modals'
import { Btn, cx, Empty, Toast } from './components/ui'
import { Dashboard } from './views/Dashboard'
import { Datos } from './views/Datos'
import { Detalle } from './views/Detalle'
import { Gastos } from './views/Gastos'
import { Login, Marca } from './views/Login'
import { Matriz } from './views/Matriz'
import { Proyectos } from './views/Proyectos'

/* ---------------- SESIÓN ---------------- */
export default function App() {
  // undefined = comprobando · null = sin sesión
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined)

  useEffect(() => {
    api
      .sesion()
      .then((r) => setSesion(r.sesion))
      .catch(() => setSesion(null))
  }, [])

  const salir = useCallback(() => {
    api.logout().catch(() => {})
    setSesion(null)
  }, [])

  if (sesion === undefined)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="lbl">CARGANDO…</span>
      </div>
    )
  if (!sesion) return <Login onOk={setSesion} />
  return (
    <AppProvider key={sesion.rol} sesion={sesion} onSalir={salir}>
      <Shell />
    </AppProvider>
  )
}

/* ---------------- MENÚ ---------------- */
const IC = {
  g: 'M3 6h18v4H3zm0 6h18v2H3zm0 4h12v2H3z',
  f: 'M4 3h10l6 6v12H4zm9 1v6h6',
  d: 'M3 13h3v7H3zM9 6h3v14H9zM15 10h3v10h-3z',
  c: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  t: 'M3 4h18v3H3zm0 6h18v3H3zm0 6h18v3H3z',
  p: 'M4 5h16v2H4zm0 6h16v2H4zm0 6h10v2H4z',
  s: 'M12 3l8 4v6c0 5-3.5 7.5-8 8-4.5-.5-8-3-8-8V7z',
}
interface Item {
  v: Vista
  lb: string
  ic: string
  pid?: string
}

function useMenu(): [string, Item[]][] {
  const { sesion, admin, cfg, lista } = useApp()
  if (!admin) {
    // Usuario de empresa: únicamente su dashboard, en solo lectura.
    const e = sesion.empresa === 2 ? 2 : 1
    return [['ANALÍTICA', [{ v: e === 1 ? 'dash1' : 'dash2', lb: 'DASHBOARD · ' + (e === 1 ? cfg.e1 : cfg.e2), ic: IC.d }]]]
  }
  return [
    ['ANALÍTICA', [
      { v: 'dash1', lb: 'DASHBOARD · ' + cfg.e1, ic: IC.d },
      { v: 'dash2', lb: 'DASHBOARD · ' + cfg.e2, ic: IC.d },
      { v: 'dashC', lb: 'DASHBOARD CONSOLIDADO', ic: IC.c },
    ]],
    ['OPERACIÓN', [
      { v: 'e1', lb: 'MATRIZ · ' + cfg.e1, ic: IC.t },
      { v: 'e2', lb: 'MATRIZ · ' + cfg.e2, ic: IC.t },
    ]],
    ['GASTOS', [
      { v: 'g1', lb: 'GASTOS · ' + cfg.e1, ic: IC.g },
      { v: 'g2', lb: 'GASTOS · ' + cfg.e2, ic: IC.g },
    ]],
    ['DETALLE POR PROYECTO', lista.map((p) => ({
      v: 'det' as Vista, lb: (Number(p.empresa) === 1 ? 'E1 · ' : 'E2 · ') + p.nombre, ic: IC.f, pid: p.id,
    }))],
    ['GESTIÓN', [
      { v: 'proy', lb: 'PROYECTOS', ic: IC.p },
      { v: 'datos', lb: 'DATOS Y ACCESO', ic: IC.s },
    ]],
  ]
}

function useTitulo(): [string, string] {
  const { vista: v, cfg, proys, det } = useApp()
  switch (v) {
    case 'det': {
      const p = det ? proys[det] : undefined
      return ['DETALLE POR PROYECTO', p ? p.nombre + ' · REGISTRO DE RUBROS' : 'DETALLE']
    }
    case 'g1': return ['GASTOS', cfg.e1 + ' · REGISTRO DE GASTOS']
    case 'g2': return ['GASTOS', cfg.e2 + ' · REGISTRO DE GASTOS']
    case 'dash1': return ['ANALÍTICA', cfg.e1 + ' · DASHBOARD']
    case 'dash2': return ['ANALÍTICA', cfg.e2 + ' · DASHBOARD']
    case 'dashC': return ['ANALÍTICA', 'DASHBOARD CONSOLIDADO']
    case 'e1': return ['OPERACIÓN', cfg.e1 + ' · MATRIZ DE PAGOS']
    case 'e2': return ['OPERACIÓN', cfg.e2 + ' · MATRIZ DE PAGOS']
    case 'proy': return ['GESTIÓN', 'ADMINISTRACIÓN DE PROYECTOS']
    default: return ['GESTIÓN', 'DATOS Y CONTROL DE ACCESO']
  }
}

/* ---------------- ACCIONES DE LA BARRA SUPERIOR ---------------- */
function AccionesVista() {
  const { admin, vista: v, cfg, proys, det, porEmp, nomEmp, ir, toast } = useApp()
  const mod = useModales()
  if (!admin) return null
  const exportar = (nombre: string, texto: string) => toast(bajar(nombre, texto) ? 'ARCHIVO GENERADO' : 'NO SE PUDO EXPORTAR')

  if (v === 'e1' || v === 'e2') {
    const e = v === 'e1' ? 1 : 2
    return (
      <>
        <Btn onClick={mod.pagoRapido}>⚡ REGISTRAR PAGO</Btn>
        <Btn onClick={() => exportar('FLUJO_PAGOS_' + cfg.anio + '.csv', csvFlujo(porEmp(e), cfg))}>EXPORTAR</Btn>
        <Btn pri onClick={() => mod.nuevoProyecto(e)}>+ PROYECTO</Btn>
      </>
    )
  }
  if (v === 'proy') return <Btn pri onClick={() => mod.nuevoProyecto()}>+ PROYECTO</Btn>
  if (v === 'g1' || v === 'g2') {
    const e = v === 'g1' ? 1 : 2
    return (
      <>
        <Btn onClick={() => exportar('GASTOS_EMPRESA_' + e + '_' + cfg.anio + '.csv', csvGastosEmpresa(porEmp(e), nomEmp(e)))}>
          EXPORTAR GASTOS
        </Btn>
        <Btn pri onClick={() => ir(e === 1 ? 'e1' : 'e2')}>VER MATRIZ</Btn>
      </>
    )
  }
  if (v === 'det') {
    const p = det ? proys[det] : undefined
    if (!p) return null
    return (
      <>
        <Btn onClick={() => exportar('GASTOS_' + p.nombre.replace(/[^A-Z0-9]+/gi, '_') + '_' + cfg.anio + '.csv', csvGastosProyecto(p))}>
          EXPORTAR GASTOS
        </Btn>
        <Btn onClick={() => ir(Number(p.empresa) === 1 ? 'e1' : 'e2')}>VOLVER A LA MATRIZ</Btn>
      </>
    )
  }
  return null
}

/* ---------------- ARMAZÓN ---------------- */
function Shell() {
  const { sesion, admin, listo, cfg, sync, vista, det, ir, salir, modal, recargar } = useApp()
  const menu = useMenu()
  const [crumb, titulo] = useTitulo()

  let cuerpo: ReactNode
  if (!listo) cuerpo = <Empty>{sync.cls === 'bad' ? 'NO SE PUDO CARGAR LA INFORMACIÓN' : 'CARGANDO INFORMACIÓN…'}</Empty>
  else if (vista === 'dash1') cuerpo = <Dashboard sc={1} />
  else if (vista === 'dash2') cuerpo = <Dashboard sc={2} />
  else if (vista === 'dashC') cuerpo = <Dashboard sc="A" />
  else if (vista === 'e1' || vista === 'e2') cuerpo = <Matriz key={vista} e={vista === 'e1' ? 1 : 2} />
  else if (vista === 'g1' || vista === 'g2') cuerpo = <Gastos key={vista} e={vista === 'g1' ? 1 : 2} />
  else if (vista === 'det') cuerpo = <Detalle />
  else if (vista === 'proy') cuerpo = <Proyectos />
  else cuerpo = <Datos key={cfg.anio + cfg.e1 + cfg.e2} />

  return (
    <div className="grid min-h-screen grid-cols-1 min-[901px]:grid-cols-[214px_1fr]">
      {/* Menú lateral (en móvil se vuelve una barra horizontal) */}
      <aside className="flex overflow-x-auto border-b border-line bg-white min-[901px]:sticky min-[901px]:top-0 min-[901px]:h-screen min-[901px]:flex-col min-[901px]:overflow-x-visible min-[901px]:border-r min-[901px]:border-b-0">
        <div className="border-r border-line px-[18px] pt-[18px] pb-4 whitespace-nowrap min-[901px]:border-r-0 min-[901px]:border-b">
          <Marca sub={'EJERCICIO ' + cfg.anio} />
        </div>
        <nav aria-label="SECCIONES" className="flex flex-1 gap-1 p-2.5 min-[901px]:block min-[901px]:overflow-y-auto min-[901px]:px-2.5 min-[901px]:py-3.5">
          {menu.map(([grupo, items]) =>
            items.length ? (
              <div key={grupo} className="contents min-[901px]:block">
                <div className="lbl hidden px-2 pt-3.5 pb-[7px] tracking-[.16em] first:pt-0.5 min-[901px]:block">{grupo}</div>
                {items.map((it) => {
                  const on = vista === it.v && (!it.pid || det === it.pid)
                  return (
                    <button
                      key={it.v + (it.pid || '')}
                      type="button"
                      aria-current={on ? 'page' : undefined}
                      onClick={() => ir(it.v, it.pid)}
                      className={cx(
                        'flex w-full items-center gap-[9px] rounded-ui border-l-2 px-[9px] py-2 text-left text-[10.5px] tracking-[.06em] whitespace-nowrap uppercase transition-colors',
                        on ? 'border-rey bg-tint font-semibold text-rey' : 'border-transparent font-medium text-ink3 hover:bg-soft',
                      )}
                    >
                      <svg className={cx('size-[13px] flex-none', on ? 'opacity-100' : 'opacity-75')} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={it.ic} />
                      </svg>
                      {it.lb}
                    </button>
                  )
                })}
              </div>
            ) : null,
          )}
        </nav>
        <div className="hidden items-center justify-between gap-1.5 border-t border-line px-3.5 py-3 text-[8.5px] tracking-[.1em] text-mut2 uppercase min-[901px]:flex">
          <button type="button" title="ACTUALIZAR DATOS" onClick={recargar} className="tracking-[.1em] uppercase hover:text-rey">
            {sync.t}
          </button>
          <span
            className={cx(
              'size-1.5 flex-none rounded-full',
              sync.cls === 'ok' ? 'bg-ok' : sync.cls === 'lo' ? 'bg-oro' : sync.cls === 'bad' ? 'bg-bad' : 'bg-mut2',
            )}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[54px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-white/95 px-3.5 py-2 backdrop-blur-[6px] min-[901px]:px-[22px]">
          <div>
            <div className="mb-0.5 text-[8.5px] tracking-[.14em] text-mut2 uppercase">{crumb}</div>
            <h2 className="text-[12px] font-semibold tracking-[.1em] uppercase">{titulo}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AccionesVista />
            <span className="inline-flex items-center gap-[7px] rounded-full border border-line bg-white px-[9px] py-[3px] text-[9px] tracking-[.1em] text-mut uppercase">
              USUARIO: <b className="text-rey">{sesion.usuario}</b>
              {!admin && <span className="text-mut2">· SOLO LECTURA</span>}
            </span>
            <Btn onClick={salir}>SALIR</Btn>
          </div>
        </header>
        <main className="flex-1 px-3.5 pt-4 pb-10 min-[901px]:px-[22px] min-[901px]:pt-5 min-[901px]:pb-11">{cuerpo}</main>
      </div>

      {modal}
      <Toast />
    </div>
  )
}
