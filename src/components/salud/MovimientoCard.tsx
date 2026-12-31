import { Card } from '../ui/Card'
import { numero } from './formato'
import type { DatosSalud } from './tipos'

function Dato({ nombre, valor, meta, unidad }: { nombre: string; valor: number; meta?: number; unidad?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-content-muted">{nombre}</dt>
      <dd className="whitespace-nowrap text-section tabular text-content">
        {numero(valor)}
        {meta != null && <span className="text-caption font-normal text-content-muted"> / {numero(meta)}</span>}
        {unidad && <span className="text-caption font-normal text-content-muted"> {unidad}</span>}
      </dd>
    </div>
  )
}

/** Los pasos de protagonista contra su meta, y lo demás del movimiento en una fila debajo. */
export function MovimientoCard({ datos: d }: { datos: DatosSalud }) {
  if (!d.pasos) return null
  const { valor, meta } = d.pasos
  const faltan = meta ? meta - valor : 0
  return (
    <Card padding="lg">
      <p className="text-caption text-content-muted">Pasos</p>
      <p className="mt-1 flex items-baseline gap-2 tabular">
        <span className="text-[44px] font-semibold leading-none tracking-tight text-content">{numero(valor)}</span>
        {meta != null && <span className="text-body text-content-muted">/ {numero(meta)}</span>}
      </p>
      {meta != null && (
        <>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (valor / meta) * 100)}%` }} />
          </div>
          <p className="mt-2 text-caption tabular text-content-muted">
            {faltan > 0 ? `Te faltan ${numero(faltan)} para la meta` : 'Meta cumplida'}
          </p>
        </>
      )}
      {(d.calorias || d.pisos || d.intensidad) && (
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
          {d.calorias && <Dato nombre="Activas" valor={d.calorias.activas} unidad="kcal" />}
          {d.pisos && <Dato nombre="Pisos" valor={d.pisos.valor} meta={d.pisos.meta} />}
          {d.intensidad && <Dato nombre="Min. intensos" valor={d.intensidad.valor} meta={d.intensidad.meta} />}
        </dl>
      )}
    </Card>
  )
}
