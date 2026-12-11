import type { Estado, Lote, Sesion } from '../../shared/tipos'

export class ApiError extends Error {
  status: number
  constructor(status: number, msg: string) {
    super(msg)
    this.status = status
  }
}

async function req<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch('/api/' + ruta, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ApiError(0, 'SIN CONEXIÓN CON EL SERVIDOR')
  }
  const j = await r.json().catch(() => null)
  if (!r.ok) throw new ApiError(r.status, (j && j.error) || 'ERROR DEL SERVIDOR')
  return j as T
}

export const api = {
  sesion: () => req<{ sesion: Sesion }>('sesion'),
  login: (usuario: string, clave: string) => req<{ sesion: Sesion }>('login', { usuario, clave }),
  logout: () => req<{ ok: true }>('logout', {}),
  datos: () => req<Estado>('datos'),
  lote: (l: Lote) => req<{ ok: true }>('lote', l),
}
