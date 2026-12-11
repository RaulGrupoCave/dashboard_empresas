/* Estado global de la aplicación: datos, permisos, navegación, modal y avisos. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Cfg, Lote, Proyecto, Sesion } from '../shared/tipos'
import { CFG_INICIAL } from '../shared/seed'
import { api, ApiError } from './lib/api'
import { ordenar } from './lib/calc'

export type Vista = 'dash1' | 'dash2' | 'dashC' | 'e1' | 'e2' | 'g1' | 'g2' | 'det' | 'proy' | 'datos'

interface Sync {
  t: string
  cls: '' | 'ok' | 'lo' | 'bad'
}
interface Aviso {
  id: number
  msg: string
  undo?: () => void
}

interface Ctx {
  sesion: Sesion
  /** true solo para el administrador: puede crear, actualizar y eliminar. */
  admin: boolean
  listo: boolean
  cfg: Cfg
  proys: Record<string, Proyecto>
  lista: Proyecto[]
  porEmp: (e: number) => Proyecto[]
  nomEmp: (e: number) => string
  sync: Sync
  recargar: () => void
  salir: () => void
  /* escritura (solo administrador) */
  lote: (l: Lote) => void
  put: (...ps: Proyecto[]) => void
  del: (...ids: string[]) => void
  putCfg: (c: Cfg) => void
  /* navegación */
  vista: Vista
  det: string | null
  detM: number
  ir: (v: Vista, pid?: string) => void
  abrirDet: (id: string, m?: number) => void
  setDetM: (m: number) => void
  /* filtro de periodo de los dashboards */
  desde: number
  hasta: number
  setRango: (d: number, h: number) => void
  /* interfaz */
  aviso: Aviso | null
  toast: (msg: string, undo?: () => void) => void
  cerrarAviso: () => void
  modal: ReactNode
  abrirModal: (n: ReactNode) => void
  cerrarModal: () => void
}

const AppCtx = createContext<Ctx | null>(null)

export function useApp(): Ctx {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp fuera de AppProvider')
  return c
}

export function AppProvider({ sesion, onSalir, children }: { sesion: Sesion; onSalir: () => void; children: ReactNode }) {
  const admin = sesion.rol === 'admin'
  const inicio: Vista = sesion.empresa === 2 ? 'dash2' : 'dash1'

  const [cfg, setCfg] = useState<Cfg>(CFG_INICIAL)
  const [proys, setProys] = useState<Record<string, Proyecto>>({})
  const [listo, setListo] = useState(false)
  const [sync, setSync] = useState<Sync>({ t: 'CONECTANDO', cls: 'lo' })
  const [vista, setVista] = useState<Vista>(inicio)
  const [det, setDet] = useState<string | null>(null)
  const [detM, setDetM] = useState(0)
  const [rango, setRangoSt] = useState({ desde: 1, hasta: 12 })
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [modal, setModal] = useState<ReactNode>(null)

  const toast = useCallback((msg: string, undo?: () => void) => setAviso({ id: Date.now() + Math.random(), msg, undo }), [])

  /* ---------- lectura ---------- */
  const pendientes = useRef(0)
  const cargar = useCallback(() => {
    api
      .datos()
      .then((d) => {
        if (pendientes.current) return // hay cambios locales en camino: no pisarlos
        setCfg(d.cfg)
        setProys(d.proys)
        setListo(true)
        setSync({ t: 'SINCRONIZADO', cls: 'ok' })
      })
      .catch((e: ApiError) => {
        if (e.status === 401) onSalir()
        else setSync({ t: 'SIN CONEXIÓN', cls: 'bad' })
      })
  }, [onSalir])

  useEffect(() => {
    cargar()
    // Al volver a la pestaña se traen los datos más recientes.
    const alVolver = () => {
      if (document.visibilityState === 'visible' && !pendientes.current) cargar()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [cargar])

  /* ---------- escritura (cola en orden) ---------- */
  const cola = useRef<Promise<unknown>>(Promise.resolve())
  const lote = useCallback(
    (l: Lote) => {
      if (!admin) return
      // 1) se aplica en pantalla de inmediato
      if (l.put?.length || l.del?.length)
        setProys((prev) => {
          const n = { ...prev }
          l.del?.forEach((id) => delete n[id])
          l.put?.forEach((p) => (n[p.id] = p))
          return n
        })
      if (l.cfg) setCfg(l.cfg)
      // 2) se guarda en el servidor
      pendientes.current++
      setSync({ t: 'GUARDANDO', cls: 'lo' })
      cola.current = cola.current
        .then(() => api.lote(l))
        .then(() => {
          if (--pendientes.current === 0) setSync({ t: 'SINCRONIZADO', cls: 'ok' })
        })
        .catch((e: ApiError) => {
          pendientes.current--
          setSync({ t: 'ERROR AL GUARDAR', cls: 'bad' })
          if (e.status === 401) return onSalir()
          toast('NO SE PUDO GUARDAR · ' + e.message)
          if (!pendientes.current) cargar()
        })
    },
    [admin, cargar, onSalir, toast],
  )
  const put = useCallback((...ps: Proyecto[]) => lote({ put: ps }), [lote])
  const del = useCallback((...ids: string[]) => lote({ del: ids }), [lote])
  const putCfg = useCallback((c: Cfg) => lote({ cfg: c }), [lote])

  /* ---------- navegación ---------- */
  const ir = useCallback(
    (v: Vista, pid?: string) => {
      if (!admin && v !== inicio) return // los usuarios de empresa solo tienen su dashboard
      setVista(v)
      if (pid) {
        setDet(pid)
        setDetM(0)
      }
      window.scrollTo(0, 0)
    },
    [admin, inicio],
  )
  const abrirDet = useCallback(
    (id: string, m?: number) => {
      if (!admin) return
      setDet(id)
      setDetM(m ? Number(m) : 0)
      setVista('det')
      window.scrollTo(0, 0)
    },
    [admin],
  )
  const setRango = useCallback((desde: number, hasta: number) => setRangoSt({ desde, hasta }), [])

  const lista = useMemo(() => ordenar(proys), [proys])
  const porEmp = useCallback((e: number) => lista.filter((p) => Number(p.empresa) === e), [lista])
  const nomEmp = useCallback((e: number) => (Number(e) === 1 ? cfg.e1 : cfg.e2), [cfg])

  const valor: Ctx = {
    sesion, admin, listo, cfg, proys, lista, porEmp, nomEmp, sync,
    recargar: cargar,
    salir: onSalir,
    lote, put, del, putCfg,
    vista, det, detM, ir, abrirDet, setDetM,
    desde: rango.desde, hasta: rango.hasta, setRango,
    aviso, toast,
    cerrarAviso: () => setAviso(null),
    modal,
    abrirModal: setModal,
    cerrarModal: () => setModal(null),
  }
  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>
}
