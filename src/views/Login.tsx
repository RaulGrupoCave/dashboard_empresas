import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Sesion } from '../../shared/tipos'
import { api, ApiError } from '../lib/api'
import { Btn, Fg, inp } from '../components/ui'

export function Marca({ sub }: { sub?: string }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="relative size-4 flex-none rounded-[2px] bg-rey after:absolute after:top-1 after:left-1 after:size-2 after:rounded-[1px] after:border-[1.5px] after:border-white" />
        <h1 className="text-[11.5px] font-bold tracking-[.09em] text-rey uppercase">FLUJO DE PAGOS</h1>
      </div>
      {sub && <p className="mt-[5px] pl-6 text-[8.5px] tracking-[.14em] text-mut2 uppercase">{sub}</p>}
    </div>
  )
}

export function Login({ onOk }: { onOk: (s: Sesion) => void }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const entrar = (e: FormEvent) => {
    e.preventDefault()
    if (cargando) return
    if (!usuario.trim() || !clave) return setError('INGRESE USUARIO Y CONTRASEÑA')
    setCargando(true)
    setError('')
    api
      .login(usuario, clave)
      .then((r) => onOk(r.sesion))
      .catch((err: ApiError) => {
        setError(err.message)
        setCargando(false)
      })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-soft p-5">
      <form onSubmit={entrar} className="w-full max-w-[340px] rounded-[4px] border border-line bg-white shadow-card">
        <div className="border-b border-line px-6 py-5">
          <Marca sub="CONTROL EJECUTIVO" />
        </div>
        <div className="px-6 pt-5 pb-6">
          <h2 className="mb-4 text-[12px] font-semibold tracking-[.1em] uppercase">INICIAR SESIÓN</h2>
          <Fg label="USUARIO">
            <input
              className={inp + ' !normal-case'} autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false}
              placeholder="Administrador · Empresa 1 · Empresa 2" value={usuario} onChange={(e) => setUsuario(e.target.value)}
            />
          </Fg>
          <Fg label="CONTRASEÑA">
            <input
              className={inp + ' !normal-case'} type="password" autoComplete="current-password"
              value={clave} onChange={(e) => setClave(e.target.value)}
            />
          </Fg>
          <p role="alert" className="min-h-[18px] text-[9.5px] font-semibold tracking-[.06em] text-bad uppercase">
            {error}
          </p>
          <Btn pri type="submit" disabled={cargando} className="mt-1 h-[36px] w-full">
            {cargando ? 'VERIFICANDO…' : 'ENTRAR'}
          </Btn>
        </div>
      </form>
    </main>
  )
}
