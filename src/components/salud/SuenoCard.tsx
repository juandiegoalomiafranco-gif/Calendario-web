import { Moon, Sunrise, type LucideIcon } from 'lucide-react'
import { hora12 } from '../../lib/dates'
import { cx } from '../../lib/cx'
import { Card } from '../ui/Card'
import { Anillo } from './Anillo'
import { horas, nivelSueno } from './formato'
import type { FaseSueno, Sueno } from './tipos'

const FASES: { id: FaseSueno; nombre: string; clase: string }[] = [
  { id: 'despierto', nombre: 'Despierto', clase: 'bg-sueno-despierto' },
  { id: 'rem', nombre: 'REM', clase: 'bg-sueno-rem' },
  { id: 'ligero', nombre: 'Ligero', clase: 'bg-sueno-ligero' },
  { id: 'profundo', nombre: 'Profundo', clase: 'bg-sueno-profundo' },
]

/** Los tramos de la noche en cuatro carriles: arriba despierto, abajo profundo. */
function Hipnograma({ tramos }: { tramos: NonNullable<Sueno['tramos']> }) {
  const total = tramos.reduce((s, t) => s + t.minutos, 0)
  let pasado = 0
  return (
      <div className="relative h-28" aria-hidden>
        {FASES.map((f, i) => (
          <span key={f.id} className="absolute inset-x-0 h-px bg-line" style={{ top: `${i * 25 + 12.5}%` }} />
        ))}
        {tramos.map((t, k) => {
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
  )
}

function Hora({ Icon, nombre, hora }: { Icon: LucideIcon; nombre: string; hora: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-surface-2 px-3 py-2.5">
      <Icon size={18} className="shrink-0 text-sueno-ligero" aria-hidden />
      <div className="min-w-0">
        <p className="text-caption text-content-muted">{nombre}</p>
        <p className="whitespace-nowrap text-body font-semibold tabular text-content">{hora12(hora)}</p>
      </div>
    </div>
  )
}

/** La noche entera: cuánto durmió, qué tal, de qué hora a qué hora y cuánto en cada fase. */
export function SuenoCard({ sueno }: { sueno: Sueno }) {
  const total = FASES.reduce((s, f) => s + sueno.fases[f.id], 0) || 1
  const mayor = Math.max(...FASES.map((f) => sueno.fases[f.id]), 1)
  const falta = sueno.necesidad ? sueno.necesidad - sueno.minutos : 0

  return (
    <Card padding="lg">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-caption text-content-muted">Dormiste</p>
          <p className="mt-0.5 whitespace-nowrap text-display tabular text-content">{horas(sueno.minutos)}</p>
          {sueno.necesidad != null && (
            <p className="mt-0.5 text-caption text-content-muted">
              {falta > 10 ? `Te faltaron ${horas(falta)}` : 'Lo que necesitabas'}
            </p>
          )}
        </div>
        {sueno.puntaje != null && (
          <div className="shrink-0 text-center">
            <Anillo lado={76} grosor={8} lleno={sueno.puntaje / 100} color="rgb(var(--sueno-ligero))">
              <span className="text-title leading-none tabular text-content">{sueno.puntaje}</span>
            </Anillo>
            <p className="mt-1.5 text-caption font-semibold text-content">{nivelSueno(sueno.puntaje)}</p>
          </div>
        )}
      </div>

      {sueno.desde && sueno.hasta && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Hora Icon={Moon} nombre="Te dormiste" hora={sueno.desde} />
          <Hora Icon={Sunrise} nombre="Despertaste" hora={sueno.hasta} />
        </div>
      )}

      {!!sueno.tramos?.length && (
        <div className="mt-5">
          <Hipnograma tramos={sueno.tramos} />
        </div>
      )}

      <dl className="mt-5 flex flex-col gap-3">
        {FASES.map((f) => (
          <div key={f.id} className="grid grid-cols-[5.25rem_1fr_auto] items-center gap-3 text-caption">
            <dt className="text-content-muted">{f.nombre}</dt>
            <dd className="h-3" aria-hidden>
              <span
                className={cx('block h-full rounded-r', f.clase)}
                style={{ width: `max(4px, ${(sueno.fases[f.id] / mayor) * 100}%)` }}
              />
            </dd>
            <dd className="min-w-[6.5rem] text-right tabular text-content-muted">
              <b className="font-semibold text-content">{horas(sueno.fases[f.id])}</b>
              {` · ${Math.round((sueno.fases[f.id] / total) * 100)} %`}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
