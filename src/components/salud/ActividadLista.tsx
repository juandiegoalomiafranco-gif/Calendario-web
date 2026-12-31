import { SESSION_META } from '../../data/sessionMeta'
import { relativeDay } from '../../lib/dates'
import { Card, CardHeader } from '../ui/Card'
import { Anillo } from './Anillo'
import { horas, numero } from './formato'
import type { Entreno } from './tipos'

/** Lo último que hizo. El aro es el efecto aeróbico (de 5), que también va escrito. */
export function ActividadLista({ entrenos, onVer }: { entrenos: Entreno[]; onVer: () => void }) {
  if (entrenos.length === 0) return null
  return (
    <Card>
      <CardHeader
        title="Actividad reciente"
        action={
          <button
            type="button"
            onClick={onVer}
            className="-my-3 shrink-0 text-caption font-semibold text-content-muted hover:text-content"
          >
            Ver todo
          </button>
        }
      />
      <ul className="flex flex-col divide-y divide-line">
        {entrenos.slice(0, 3).map((e) => {
          const { Icon } = SESSION_META[e.tipo]
          return (
            <li key={e.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
              <Anillo lado={52} grosor={5} lleno={(e.aerobico ?? 0) / 5} color="rgb(var(--brand-trazo))">
                <Icon size={18} className="text-content" aria-hidden />
              </Anillo>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-semibold text-content">{e.titulo}</p>
                <p className="text-caption tabular text-content-muted">
                  {[
                    horas(e.minutos),
                    e.calorias != null && `${numero(e.calorias)} kcal`,
                    e.fcMedia != null && `${numero(e.fcMedia)} ppm`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="shrink-0 text-right text-caption text-content-muted">
                <p className="first-letter:uppercase">{relativeDay(e.fecha)}</p>
                {e.aerobico != null && <p className="tabular">Efecto {numero(e.aerobico, 1)}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
