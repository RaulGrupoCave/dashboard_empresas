/* API del proyecto (Netlify Function).
   - Inicio de sesión con 3 usuarios fijos; las contraseñas viven en variables de entorno.
   - Los datos se guardan en Netlify Blobs.
   - Los permisos se aplican AQUÍ, en el servidor: solo el administrador puede escribir,
     y cada usuario de empresa recibe únicamente los datos de su empresa. */
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { CFG_INICIAL, semilla } from '../../shared/seed'
import type { Celda, Cfg, Estado, Gasto, Lote, Proyecto, Rol, Sesion } from '../../shared/tipos'

export const config: Config = { path: '/api/*' }

/* ---------------- USUARIOS ---------------- */
interface Usuario {
  nombre: string
  alias: string[]
  rol: Rol
  empresa: 0 | 1 | 2
  /** Variable de entorno con su contraseña */
  env: string
}
const USUARIOS: Usuario[] = [
  { nombre: 'Administrador', alias: ['administrador', 'admin'], rol: 'admin', empresa: 0, env: 'ADMIN_PASSWORD' },
  { nombre: 'Empresa 1', alias: ['empresa1'], rol: 'empresa1', empresa: 1, env: 'EMPRESA1_PASSWORD' },
  { nombre: 'Empresa 2', alias: ['empresa2'], rol: 'empresa2', empresa: 2, env: 'EMPRESA2_PASSWORD' },
]
const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const sesionDe = (u: Usuario): Sesion => ({
  usuario: u.nombre,
  rol: u.rol,
  empresa: u.empresa,
  puedeEditar: u.rol === 'admin',
})

/* ---------------- SESIÓN (cookie firmada) ---------------- */
const COOKIE = 'fp_sesion'
const DURACION = 60 * 60 * 24 * 7 // 7 días, en segundos

const secreto = () => {
  const s = process.env.AUTH_SECRET
  return s && s.length >= 16 ? s : null
}
const hmac = (txt: string, clave: string) => createHmac('sha256', clave).update(txt).digest('base64url')
const sha = (txt: string) => createHash('sha256').update(txt).digest()
const igual = (a: string, b: string) => timingSafeEqual(sha(a), sha(b))

function firmar(rol: Rol, clave: string): string {
  const cuerpo = Buffer.from(JSON.stringify({ rol, exp: Math.floor(Date.now() / 1000) + DURACION })).toString('base64url')
  return cuerpo + '.' + hmac(cuerpo, clave)
}
function leerSesion(req: Request): Usuario | null {
  const clave = secreto()
  if (!clave) return null
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'))
  if (!m) return null
  const [cuerpo, firma] = m[1].split('.')
  if (!cuerpo || !firma || !igual(firma, hmac(cuerpo, clave))) return null
  try {
    const d = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8')) as { rol?: string; exp?: number }
    if (!d.exp || d.exp < Date.now() / 1000) return null
    return USUARIOS.find((u) => u.rol === d.rol) || null
  } catch {
    return null
  }
}
function cookie(req: Request, valor: string, maxAge: number): string {
  const https = new URL(req.url).protocol === 'https:'
  return `${COOKIE}=${valor}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${https ? '; Secure' : ''}`
}

/* ---------------- DATOS (Netlify Blobs) ---------------- */
const almacen = () => getStore({ name: 'flujo-pagos', consistency: 'strong' })

async function leer(): Promise<Estado> {
  const e = (await almacen().get('estado', { type: 'json' })) as Estado | null
  if (e && e.proys) return { cfg: { ...CFG_INICIAL, ...e.cfg }, proys: e.proys }
  // Primera vez: se carga el flujo inicial.
  const ini: Estado = { cfg: CFG_INICIAL, proys: {} }
  semilla().forEach((p) => (ini.proys[p.id] = p))
  await almacen().setJSON('estado', ini)
  return ini
}

/** Lo que puede ver cada usuario. */
function vistaPara(e: Estado, u: Usuario): Estado {
  if (u.rol === 'admin') return e
  const proys: Estado['proys'] = {}
  for (const p of Object.values(e.proys)) {
    if (Number(p.empresa) !== u.empresa) continue
    // El dashboard solo necesita los montos de cada rubro, no su detalle.
    const meses: Proyecto['meses'] = {}
    for (const [k, c] of Object.entries(p.meses || {})) {
      meses[k] = Array.isArray(c.g)
        ? { ...c, g: c.g.map((x) => ({ id: x.id, d: '', pr: '', v: x.v, fe: '' })) }
        : c
    }
    proys[p.id] = { ...p, meses }
  }
  const cfg: Cfg = {
    anio: e.cfg.anio,
    e1: u.empresa === 1 ? e.cfg.e1 : '',
    e2: u.empresa === 2 ? e.cfg.e2 : '',
  }
  return { cfg, proys }
}

/* ---------------- VALIDACIÓN DE LO QUE ESCRIBE EL ADMIN ---------------- */
const txt = (v: unknown, max: number) => String(v ?? '').trim().toUpperCase().slice(0, max)
const num = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const ID_OK = /^[A-Za-z0-9_-]{1,64}$/

function limpiarGasto(x: unknown): Gasto | null {
  if (!x || typeof x !== 'object') return null
  const g = x as Record<string, unknown>
  const id = String(g.id ?? '')
  if (!ID_OK.test(id)) return null
  return { id, d: txt(g.d, 200), pr: txt(g.pr, 200), v: num(g.v), fe: String(g.fe ?? '').slice(0, 10) }
}
function limpiarProyecto(x: unknown): Proyecto | null {
  if (!x || typeof x !== 'object') return null
  const p = x as Record<string, unknown>
  const id = String(p.id ?? '')
  const empresa = Number(p.empresa)
  const nombre = txt(p.nombre, 120)
  if (!ID_OK.test(id) || (empresa !== 1 && empresa !== 2) || !nombre) return null
  const meses: Proyecto['meses'] = {}
  const src = p.meses && typeof p.meses === 'object' ? (p.meses as Record<string, unknown>) : {}
  for (let m = 1; m <= 12; m++) {
    const c = src[m] as Record<string, unknown> | undefined
    if (!c || typeof c !== 'object') continue
    const celda: Celda = { m: Math.max(0, num(c.m)), p: c.p ? 1 : 0, f: c.f ? String(c.f).slice(0, 10) : null }
    if (Array.isArray(c.g)) {
      const g = c.g.slice(0, 500).map(limpiarGasto).filter((r): r is Gasto => r !== null)
      if (g.length) celda.g = g
    }
    if (celda.m > 0 || celda.g) meses[m] = celda
  }
  const total = p.total == null || p.total === '' ? null : num(p.total)
  return { id, empresa, nombre, orden: num(p.orden), total: total && total > 0 ? total : null, meses }
}
function limpiarCfg(x: unknown, actual: Cfg): Cfg {
  const c = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const anio = Math.round(num(c.anio))
  return {
    anio: anio >= 2000 && anio <= 2100 ? anio : actual.anio,
    e1: txt(c.e1, 60) || 'EMPRESA 1',
    e2: txt(c.e2, 60) || 'EMPRESA 2',
  }
}

/* ---------------- RUTAS ---------------- */
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })
const error = (status: number, msg: string) => json({ error: msg }, status)
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default async function handler(req: Request): Promise<Response> {
  const ruta = new URL(req.url).pathname.replace(/^\/api\/?/, '').replace(/\/$/, '')
  const metodo = req.method

  try {
    if (ruta === 'login' && metodo === 'POST') {
      const clave = secreto()
      if (!clave) return error(503, 'FALTA CONFIGURAR AUTH_SECRET EN EL SERVIDOR')
      const b = (await req.json().catch(() => ({}))) as { usuario?: unknown; clave?: unknown }
      const u = USUARIOS.find((x) => x.alias.includes(norm(String(b.usuario ?? ''))))
      const esperada = u ? process.env[u.env] : undefined
      if (!u || !esperada || !igual(String(b.clave ?? ''), esperada)) {
        await espera(600) // frena los intentos por fuerza bruta
        return error(401, 'USUARIO O CONTRASEÑA INCORRECTOS')
      }
      return json({ sesion: sesionDe(u) }, 200, { 'set-cookie': cookie(req, firmar(u.rol, clave), DURACION) })
    }

    if (ruta === 'logout' && metodo === 'POST') {
      return json({ ok: true }, 200, { 'set-cookie': cookie(req, '', 0) })
    }

    // De aquí en adelante todo exige sesión.
    const u = leerSesion(req)
    if (!u) return error(401, 'SESIÓN NO VÁLIDA')

    if (ruta === 'sesion' && metodo === 'GET') return json({ sesion: sesionDe(u) })

    if (ruta === 'datos' && metodo === 'GET') return json(vistaPara(await leer(), u))

    if (ruta === 'lote' && metodo === 'POST') {
      if (u.rol !== 'admin') return error(403, 'SOLO EL ADMINISTRADOR PUEDE MODIFICAR')
      const b = (await req.json().catch(() => null)) as Lote | null
      if (!b || typeof b !== 'object') return error(400, 'SOLICITUD NO VÁLIDA')
      const e = await leer()
      if (b.cfg) e.cfg = limpiarCfg(b.cfg, e.cfg)
      if (Array.isArray(b.del)) b.del.forEach((id) => delete e.proys[String(id)])
      if (Array.isArray(b.put)) {
        for (const x of b.put) {
          const p = limpiarProyecto(x)
          if (!p) return error(400, 'PROYECTO NO VÁLIDO')
          e.proys[p.id] = p
        }
      }
      if (Object.keys(e.proys).length > 500) return error(400, 'DEMASIADOS PROYECTOS')
      await almacen().setJSON('estado', e)
      return json({ ok: true })
    }

    return error(404, 'RUTA NO ENCONTRADA')
  } catch (err) {
    console.error('[api]', ruta, err)
    return error(500, 'ERROR DEL SERVIDOR')
  }
}
