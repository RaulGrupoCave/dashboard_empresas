import { useRef, useState } from 'react'
import type { Estado } from '../../shared/tipos'
import { semilla } from '../../shared/seed'
import { useApp } from '../store'
import { totFijo } from '../lib/calc'
import { bajar, csvFlujo } from '../lib/exportar'
import { clon, fmt0 } from '../lib/format'
import { useModales } from '../components/modals'
import { Btn, Card, CardHead, Fg, Grid2, inp, Note } from '../components/ui'

const USUARIOS: [string, string, string][] = [
  ['ADMINISTRADOR', 'CREAR · ACTUALIZAR · ELIMINAR', 'VE Y MODIFICA TODO: LAS DOS EMPRESAS, PROYECTOS, PAGOS Y GASTOS.'],
  ['EMPRESA 1', 'SOLO LECTURA', 'VE ÚNICAMENTE EL DASHBOARD DE LA EMPRESA 1.'],
  ['EMPRESA 2', 'SOLO LECTURA', 'VE ÚNICAMENTE EL DASHBOARD DE LA EMPRESA 2.'],
]

/** Parámetros, usuarios, respaldo y mantenimiento. */
export function Datos() {
  const { cfg, proys, lista, lote, put, del, putCfg, toast } = useApp()
  const mod = useModales()
  const [anio, setAnio] = useState(String(cfg.anio))
  const [e1, setE1] = useState(cfg.e1)
  const [e2, setE2] = useState(cfg.e2)
  const archivo = useRef<HTMLInputElement>(null)

  const exportar = (nombre: string, texto: string) => toast(bajar(nombre, texto) ? 'ARCHIVO GENERADO' : 'NO SE PUDO EXPORTAR')

  const importar = (f: File) => {
    const fr = new FileReader()
    fr.onload = () => {
      try {
        const d = JSON.parse(String(fr.result)) as Partial<Estado>
        const ps = d.proys ? Object.values(d.proys) : []
        if (!d.cfg && !ps.length) throw new Error('vacío')
        lote({ cfg: d.cfg ? { ...cfg, ...d.cfg } : undefined, put: ps })
        toast('RESPALDO IMPORTADO')
      } catch {
        toast('ARCHIVO NO VÁLIDO')
      }
    }
    fr.readAsText(f)
  }

  return (
    <>
      <Grid2>
        <Card>
          <CardHead titulo="USUARIOS Y PERMISOS" hint="3 USUARIOS" />
          <div className="p-3.5">
            <table className="gx">
              <thead>
                <tr>
                  <th>USUARIO</th>
                  <th>PERMISO</th>
                  <th>ALCANCE</th>
                </tr>
              </thead>
              <tbody>
                {USUARIOS.map(([u, p, a]) => (
                  <tr key={u}>
                    <td className="font-semibold tracking-[.07em] whitespace-nowrap">{u}</td>
                    <td className="tracking-[.05em] whitespace-nowrap text-rey">{p}</td>
                    <td className="tracking-[.04em] text-mut">{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Note className="!mt-3">
              LAS CONTRASEÑAS NO SE GUARDAN EN LA PÁGINA: SE DEFINEN EN NETLIFY (PROJECT CONFIGURATION › ENVIRONMENT VARIABLES) CON
              LAS VARIABLES ADMIN_PASSWORD, EMPRESA1_PASSWORD Y EMPRESA2_PASSWORD. EL SERVIDOR RECHAZA CUALQUIER CAMBIO QUE NO
              VENGA DEL ADMINISTRADOR.
            </Note>
          </div>
        </Card>
        <Card>
          <CardHead titulo="PARÁMETROS DEL EJERCICIO" />
          <div className="p-3.5">
            <Fg label="AÑO DEL EJERCICIO">
              <input className={inp} type="number" value={anio} onChange={(e) => setAnio(e.target.value)} />
            </Fg>
            <div className="grid grid-cols-2 gap-2.5">
              <Fg label="NOMBRE EMPRESA 1">
                <input className={inp} value={e1} onChange={(e) => setE1(e.target.value)} />
              </Fg>
              <Fg label="NOMBRE EMPRESA 2">
                <input className={inp} value={e2} onChange={(e) => setE2(e.target.value)} />
              </Fg>
            </div>
            <Btn
              pri
              onClick={() => {
                putCfg({
                  anio: Number(anio) || cfg.anio,
                  e1: (e1.trim() || 'EMPRESA 1').toUpperCase(),
                  e2: (e2.trim() || 'EMPRESA 2').toUpperCase(),
                })
                toast('PARÁMETROS GUARDADOS')
              }}
            >
              GUARDAR PARÁMETROS
            </Btn>
          </div>
        </Card>
      </Grid2>

      <Grid2>
        <Card>
          <CardHead titulo="RESPALDO Y TRASPASO" />
          <div className="p-3.5">
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => exportar('FLUJO_PAGOS_' + cfg.anio + '.csv', csvFlujo(lista, cfg))}>EXPORTAR CSV</Btn>
              <Btn onClick={() => exportar('RESPALDO_FLUJO_' + cfg.anio + '.json', JSON.stringify({ cfg, proys }, null, 1))}>
                RESPALDO JSON
              </Btn>
              <Btn onClick={() => archivo.current?.click()}>IMPORTAR JSON</Btn>
            </div>
            <input
              ref={archivo} type="file" accept=".json,application/json" className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) importar(f)
                e.target.value = ''
              }}
            />
            <Note className="!mt-3.5">
              ORIGEN DE DATOS: <b>NETLIFY BLOBS</b> · REGISTROS: <b>{lista.length}</b> · CONTRATADO: <b>{fmt0(totFijo(lista))}</b>
            </Note>
          </div>
        </Card>
        <Card>
          <CardHead titulo="ZONA DE MANTENIMIENTO" />
          <div className="flex flex-wrap items-start gap-2 p-3.5">
            <Btn
              onClick={() =>
                mod.confirmar(
                  'REINICIAR ESTADOS',
                  'TODOS LOS PAGOS VOLVERÁN A ESTADO PENDIENTE. LOS MONTOS Y LOS RUBROS DE GASTO NO SE MODIFICAN.',
                  () => {
                    put(
                      ...lista.map((p) => {
                        const n = clon(p)
                        Object.values(n.meses).forEach((c) => {
                          c.p = 0
                          c.f = null
                        })
                        return n
                      }),
                    )
                    toast('ESTADOS REINICIADOS')
                  },
                  'REINICIAR',
                )
              }
            >
              REINICIAR ESTADOS DE PAGO
            </Btn>
            <Btn
              onClick={() =>
                mod.confirmar(
                  'CARGAR FLUJO INICIAL',
                  'SE CARGARÁN LOS 13 PROYECTOS BASE DE AMBAS EMPRESAS. LOS PROYECTOS CON EL MISMO CÓDIGO SERÁN REEMPLAZADOS.',
                  () => {
                    put(...semilla())
                    toast('FLUJO INICIAL CARGADO')
                  },
                  'CARGAR',
                )
              }
            >
              RECARGAR FLUJO INICIAL
            </Btn>
            <Btn
              onClick={() =>
                mod.confirmar(
                  'BORRAR TODO',
                  'SE ELIMINARÁN TODOS LOS PROYECTOS DE AMBAS EMPRESAS. ESTA ACCIÓN NO SE PUEDE DESHACER.',
                  () => {
                    del(...lista.map((p) => p.id))
                    toast('BASE VACIADA')
                  },
                  'BORRAR TODO',
                )
              }
            >
              BORRAR TODOS LOS PROYECTOS
            </Btn>
          </div>
        </Card>
      </Grid2>
    </>
  )
}
