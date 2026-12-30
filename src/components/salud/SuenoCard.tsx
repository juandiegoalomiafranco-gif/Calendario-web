import { hora12 } from '../../lib/dates'
import { cx } from '../../lib/cx'
import { Card, CardHeader } from '../ui/Card'
import { horas } from './formato'
import type { FaseSueno, Sueno } from './tipos'

const FASES: { id: FaseSueno; nombre: string; clase: string }[] = [
  { id: 'despierto', nombre: 'Despierto', clase: 'bg-sueno-despierto' },
  { id: 'rem', nombre: 'REM', clase: 'bg-sueno-rem' },
  { id: 'ligero', nombre: 'Ligero', clase: 'bg-sueno-ligero' },
  { id: 'profundo', nombre: 'Profundo', clase: 'bg-sueno-profundo' },
]

/** Los tramos de la noche en cuatro carriles: arriba despierto, abajo profundo. */
function Hipnograma({ sueno }: { sueno: Sueno }) {
  const total = sueno.tramos!.reduce((s, t) => s + t.minutos, 0)
  let pasado = 0
  return (
    <div>
      <div className="relative h-28" aria-hidden>
        {FASES.map((f, i) => (
          <span key={f.id} className="absolute inset-x-0 h-px bg-line" style={{ top: `${i * 25 + 12.5}%` }} />
        ))}
        {sueno.tramos!.map((t, k) => {
          const izq = (pasado / total) * 100
          pasado += t.minutos
          const carril = FASES.findIndex((f) => f.id === t.fase)
          return (
            <span
              key={k}
              className={cx('absolute h-[18%] rounded', FASES[carril].clase)}
              style={{
                left: `${izq}%`,
                width: `max(3px, calc(${(t.minutos / total) * 100}% - 1px))`,
                top: `${carril * 25 + 3.5}%`,
              }}
            />
          )
        })}
      </div>
      {sueno.desde && sueno.hasta && (
        <p className="mt-1 flex justify-between text-caption tabular text-content-muted">
          <span>{hora12(sueno.desde)}</span>
          <span>{hora12(sueno.hasta)}</span>
        </p>
      )}
    </div>
  )
}

/** La noche entera: cuánto durmió, cómo se repartió y cuánto fue de cada fase. */
export function SuenoCard({ sueno }: { sueno: Sueno }) {
  const total = FASES.reduce((s, f) => s + sueno.fases[f.id], 0) || 1
  const falta = sueno.necesidad ? sueno.necesidad - sueno.minutos : 0

  return (
    <Card>
      <CardHeader title="La noche" />
      <p className="text-display tabular text-content">{horas(sueno.minutos)}</p>
      {sueno.necesidad != null && (
        <p className="mt-0.5 text-caption text-content-muted">
          Necesitabas {horas(sueno.necesidad)}
          {falta > 10 ? `: te faltaron ${horas(falta)}` : ': cumplido'}
        </p>
      )}

      <div className="mt-5">
        {sueno.tramos?.length ? (
          <Hipnograma sueno={sueno} />
        ) : (
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {FASES.map((f) => (
              <span key={f.id} className={f.clase} style={{ width: `${(sueno.fases[f.id] / total) * 100}%` }} />
            ))}
          </div>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3">
        {FASES.map((f) => (
          <div key={f.id} className="flex items-start gap-2">
            <span className={cx('mt-1 h-3 w-3 shrink-0 rounded', f.clase)} aria-hidden />
            <div className="min-w-0">
              <dt className="text-caption text-content-muted">
                {f.nombre} · {Math.round((sueno.fases[f.id] / total) * 100)} %
              </dt>
              <dd className="text-body font-semibold tabular text-content">{horas(sueno.fases[f.id])}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Card>
  )
}
