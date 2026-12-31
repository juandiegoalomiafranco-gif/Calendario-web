import { Card, CardHeader } from '../ui/Card'
import { cx } from '../../lib/cx'
import { Anillo } from './Anillo'
import { numero } from './formato'
import type { Nutricion } from './tipos'

const MACROS = [
  { id: 'proteina', nombre: 'Proteína', clase: 'bg-cat-rose' },
  { id: 'carbos', nombre: 'Carbohidratos', clase: 'bg-cat-blue' },
  { id: 'grasa', nombre: 'Grasa', clase: 'bg-cat-amber' },
] as const

/** Calorías del día en un aro y cada macro contra su meta. */
export function NutricionCard({ nutricion: n }: { nutricion: Nutricion }) {
  return (
    <Card>
      <CardHeader title="Nutrición" />
      <div className="flex items-center gap-5">
        <Anillo lado={116} grosor={11} lleno={n.meta ? n.kcal / n.meta : 0} color="rgb(var(--brand-trazo))">
          <span className="block text-center">
            <span className="block text-title leading-none tabular text-content">{numero(n.kcal)}</span>
            <span className="mt-1 block text-caption text-content-muted">
              {n.meta ? `de ${numero(n.meta)} kcal` : 'kcal'}
            </span>
          </span>
        </Anillo>
        <dl className="flex min-w-0 flex-1 flex-col gap-3">
          {MACROS.map((m) => {
            const { g, meta } = n[m.id]
            return (
              <div key={m.id}>
                <div className="flex items-baseline justify-between gap-2 text-caption">
                  <dt className="truncate text-content-muted">{m.nombre}</dt>
                  <dd className="shrink-0 font-semibold tabular text-content">
                    {numero(g)}
                    <span className="font-normal text-content-muted">{meta ? ` / ${numero(meta)} g` : ' g'}</span>
                  </dd>
                </div>
                {meta != null && (
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
                    <div className={cx('h-full rounded-full', m.clase)} style={{ width: `${Math.min(100, (g / meta) * 100)}%` }} />
                  </div>
                )}
              </div>
            )
          })}
        </dl>
      </div>
    </Card>
  )
}
