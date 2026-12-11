import { useState } from 'react'
import type { FiltroEstado } from '../lib/calc'
import { C } from '../lib/const'
import { MatrizCard } from '../components/MatrizCard'
import { useModales } from '../components/modals'
import { Bar, Btn, Card, Chip, fld, Lg, LgItem, Sep } from '../components/ui'

const ESTADOS: [FiltroEstado, string][] = [
  ['todos', 'TODOS'], ['pend', 'PENDIENTES'], ['pag', 'PAGADOS'], ['venc', 'VENCIDOS'],
]

export function Matriz({ e }: { e: number }) {
  const mod = useModales()
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState<FiltroEstado>('todos')
  return (
    <>
      <Bar>
        <label className="lbl flex items-center gap-2.5">
          BUSCAR
          <input className={fld + ' w-[170px]'} placeholder="NOMBRE DE PROYECTO" value={q} onChange={(ev) => setQ(ev.target.value)} />
        </label>
        <Sep />
        <span className="lbl">ESTADO</span>
        {ESTADOS.map(([k, l]) => (
          <Chip key={k} on={estado === k} onClick={() => setEstado(k)}>
            {l}
          </Chip>
        ))}
        <Sep />
        <Btn sm onClick={mod.pagoRapido}>
          ⚡ REGISTRAR PAGO
        </Btn>
        <Sep />
        <span className="lbl">
          CLIC EN EL MONTO = EDITAR · ENTER GUARDA · TAB PASA AL SIGUIENTE MES · CASILLA ✓ = MARCAR PAGADO
        </span>
      </Bar>
      <Card>
        <div className="px-3.5 py-2.5">
          <Lg>
            <LgItem style={{ background: C.tint2, border: '1px solid #BFCCEB' }}>✓ PAGADO</LgItem>
            <LgItem style={{ background: '#fff', border: '1px solid #D0D5DD' }}>PROGRAMADO SIN PAGAR</LgItem>
            <LgItem style={{ background: '#fff', border: '1px solid #E4A6A1', boxShadow: 'inset 2px 0 0 #E4A6A1' }}>! VENCIDO</LgItem>
            <LgItem style={{ background: '#FBF3E4', border: '1px solid #E8D4AE' }}>≠ CALENDARIO NO CUADRA CON EL TOTAL FIJO</LgItem>
          </Lg>
        </div>
      </Card>
      <MatrizCard e={e} q={q} estado={estado} />
    </>
  )
}
