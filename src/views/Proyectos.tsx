import { semilla } from '../../shared/seed'
import { useApp } from '../store'
import { MESES } from '../lib/const'
import { fijo, mto, pagP, sumMeses } from '../lib/calc'
import { clon, fmtC, uid } from '../lib/format'
import { useModales } from '../components/modals'
import { Bar, Btn, Card, Empty, Ib, Sep, Tw } from '../components/ui'

/** Alta, edición y baja de proyectos. */
export function Proyectos() {
  const { cfg, lista, nomEmp, proys, put, toast, abrirDet } = useApp()
  const mod = useModales()

  const duplicar = (id: string) => {
    const p = proys[id]
    if (!p) return
    const n = clon(p)
    n.id = uid()
    n.nombre = p.nombre + ' (COPIA)'
    // La copia arranca sin pagos ni gastos.
    Object.keys(n.meses).forEach((k) => {
      if (Number(n.meses[k].m)) n.meses[k] = { m: n.meses[k].m, p: 0, f: null }
      else delete n.meses[k]
    })
    put(n)
    toast('PROYECTO DUPLICADO')
  }

  return (
    <>
      <Bar>
        <span className="lbl">ALTA, EDICIÓN Y BAJA DE PROYECTOS</span>
        <Sep />
        <span className="lbl">
          {lista.length} REGISTROS · EJERCICIO {cfg.anio}
        </span>
      </Bar>
      <Card>
        <Tw>
          <table className="mx">
            <thead>
              <tr>
                <th className="px">PROYECTO</th>
                <th className="!text-left">EMPRESA</th>
                <th>TOTAL FIJO</th>
                <th>PROGRAMADO</th>
                <th>DIFERENCIA</th>
                <th>PAGADO</th>
                <th>MESES</th>
                <th className="!text-center">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {!lista.length && (
                <tr>
                  <td colSpan={8}>
                    <Empty>
                      <p>NO HAY PROYECTOS CARGADOS</p>
                      <Btn
                        pri className="mt-3.5"
                        onClick={() =>
                          mod.confirmar(
                            'CARGAR FLUJO INICIAL',
                            'SE CARGARÁN LOS 13 PROYECTOS BASE DE AMBAS EMPRESAS.',
                            () => {
                              put(...semilla())
                              toast('FLUJO INICIAL CARGADO')
                            },
                            'CARGAR',
                          )
                        }
                      >
                        CARGAR FLUJO INICIAL
                      </Btn>
                    </Empty>
                  </td>
                </tr>
              )}
              {lista.map((p) => {
                const f = fijo(p)
                const pr = sumMeses(p)
                const cuadra = Math.abs(pr - f) < 1
                return (
                  <tr key={p.id}>
                    <td className="px">
                      <span className="text-[10.5px] font-semibold tracking-[.07em] uppercase">{p.nombre}</span>
                    </td>
                    <td className="n !text-left text-[9.5px] tracking-[.07em] text-mut">{nomEmp(p.empresa)}</td>
                    <td className="n font-bold">{fmtC(f)}</td>
                    <td className="n text-mut">{fmtC(pr)}</td>
                    <td className="n" style={{ color: cuadra ? '#98A2B3' : '#8A5A12' }}>{cuadra ? 'CUADRA' : fmtC(f - pr)}</td>
                    <td className="n font-semibold text-rey">{fmtC(pagP(p))}</td>
                    <td className="n">{MESES.filter((m) => mto(p, m)).length}</td>
                    <td className="n !text-center">
                      <span className="inline-flex gap-1">
                        <Ib title="DETALLE DE GASTOS" onClick={() => abrirDet(p.id)}>⊞</Ib>
                        <Ib title="EDITAR" onClick={() => mod.editarProyecto(p.id)}>✎</Ib>
                        <Ib title="DUPLICAR" onClick={() => duplicar(p.id)}>⧉</Ib>
                        <Ib title="ELIMINAR" onClick={() => mod.eliminarProyecto(p.id)}>✕</Ib>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Tw>
      </Card>
    </>
  )
}
