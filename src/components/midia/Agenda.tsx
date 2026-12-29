import { useState } from 'react'
import { ChevronDown, GraduationCap, Plus } from 'lucide-react'
import { EVENT_TYPE_META } from '../../hooks/useCalendarEvents'
import type { DayPlanItem } from '../../hooks/useDayPlan'
import { colorOf } from '../../data/palette'
import { hora12 } from '../../lib/dates'
import { aHora, duracion, type Bloque } from '../../lib/planDia'
import { cx } from '../../lib/cx'
import { CasillaHecho } from './CasillaHecho'

interface AgendaProps {
  bloques: Bloque[]
  /** Minuto actual si se está viendo hoy. */
  ahora?: number
  onHueco: (desde: number, hasta: number) => void
  onAbrir: (item: DayPlanItem) => void
  onTachar: (item: DayPlanItem) => void
}

/** Más tiempo, más alto; con tope para que un día entero quepa sin perderse. */
const alto = (min: number) => Math.min(132, Math.max(60, Math.round(min * 0.8)))

/** El día en orden, con los huecos libres a la vista: tocar uno lo llena. */
export function Agenda({ bloques, ahora, onHueco, onAbrir, onTachar }: AgendaProps) {
  const [verClases, setVerClases] = useState(false)

  return (
    <ol className="flex flex-col gap-2">
      {bloques.map((b) => {
        const vivo = ahora != null && b.tipo !== 'libre' && ahora >= b.desde && ahora < b.hasta
        const pasado = ahora != null && b.hasta <= ahora
        return (
          <li key={b.id} className="flex gap-3">
            <span className="w-[68px] shrink-0 pt-3 text-right">
              <span
                className={cx(
                  'tabular block text-caption font-semibold',
                  b.tipo === 'libre' ? 'text-content-subtle' : 'text-content',
                )}
              >
                {hora12(aHora(b.desde))}
              </span>
            </span>

            {b.tipo === 'libre' ? (
              <button
                type="button"
                onClick={() => onHueco(b.desde, b.hasta)}
                className="group flex min-h-[52px] min-w-0 flex-1 items-center gap-2 rounded-[18px] border border-dashed border-line-strong px-4 text-left text-caption text-content-muted transition-colors hover:border-content hover:text-content"
              >
                <span className="flex-1">
                  <span className="font-semibold">Libre</span> · {duracion(b.hasta - b.desde)}
                </span>
                <Plus size={16} aria-hidden />
                <span className="sr-only">Añadir algo aquí</span>
              </button>
            ) : (
              <div
                // El colegio ya ocupa lo suyo con la tira de materias: estirarlo dejaba un hueco vacío.
                style={b.tipo === 'colegio' ? undefined : { minHeight: alto(b.hasta - b.desde) }}
                className={cx(
                  'min-w-0 flex-1 rounded-[18px] border',
                  vivo ? 'border-content bg-brand-soft' : 'border-line bg-surface',
                  pasado && !vivo && 'opacity-60',
                )}
              >
                {b.tipo === 'colegio' && (
                  <>
                    <button
                      type="button"
                      aria-expanded={verClases}
                      onClick={() => setVerClases((v) => !v)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cat-soft-blue text-cat-blue">
                        <GraduationCap size={18} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-body font-semibold text-content">Colegio</span>
                          {vivo && <Ahora />}
                        </span>
                        <span className="block text-caption text-content-muted">
                          {b.clases.length} clases · hasta las {hora12(aHora(b.hasta))}
                        </span>
                      </span>
                      <ChevronDown
                        size={17}
                        aria-hidden
                        className={cx('text-content-muted transition-transform', verClases && 'rotate-180')}
                      />
                    </button>
                    {verClases ? (
                      <ul className="flex flex-col gap-2 border-t border-line px-4 py-3">
                        {b.clases.map((c) => (
                          <li key={c.period} className="flex items-center gap-3 text-caption">
                            <span className="tabular w-11 shrink-0 text-right text-content-muted">{c.start}</span>
                            <span className={cx('h-4 w-1 shrink-0 rounded-full', c.color.dot)} />
                            <span className="min-w-0 flex-1 truncate font-semibold text-content">{c.cls.name}</span>
                            <span className="shrink-0 text-content-muted">{c.room}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      // Las materias como una tira de colores: el día de un vistazo.
                      <div className="mx-4 mb-4 flex h-1.5 gap-1" aria-hidden>
                        {b.clases.map((c) => (
                          <span
                            key={c.period}
                            style={{ flexGrow: c.endMin - c.startMin }}
                            className={cx('rounded-full', c.color.dot)}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}

                {b.tipo === 'evento' && (
                  <div className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={cx(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                        colorOf(EVENT_TYPE_META[b.evento.type].color.key).soft,
                      )}
                    >
                      <IconoEvento tipo={b.evento.type} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-body font-semibold text-content">{b.evento.title}</span>
                        {vivo && <Ahora />}
                      </span>
                      <span className="block truncate text-caption text-content-muted">
                        {[b.evento.endTime && `hasta las ${hora12(b.evento.endTime)}`, b.evento.location]
                          .filter(Boolean)
                          .join(' · ') || 'Del calendario'}
                      </span>
                    </span>
                  </div>
                )}

                {b.tipo === 'plan' && (
                  <div className="flex items-start gap-3 px-4 py-3">
                    <CasillaHecho hecho={b.item.done} titulo={b.item.title} onClick={() => onTachar(b.item)} />
                    <button
                      type="button"
                      onClick={() => onAbrir(b.item)}
                      className="min-w-0 flex-1 text-left"
                      aria-label={`Editar ${b.item.title}`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={cx(
                            'line-clamp-2 text-body font-semibold',
                            b.item.done ? 'text-content-muted line-through' : 'text-content',
                          )}
                        >
                          {b.item.title}
                        </span>
                        {vivo && !b.item.done && <Ahora />}
                      </span>
                      <span className="block text-caption text-content-muted">
                        {duracion(b.item.durationMin)} · hasta las {hora12(aHora(b.hasta % 1440))}
                      </span>
                      {b.item.notes && (
                        <span className="mt-1 line-clamp-2 block text-caption text-content-muted">{b.item.notes}</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Ahora() {
  return (
    <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-brand-on">Ahora</span>
  )
}

function IconoEvento({ tipo }: { tipo: keyof typeof EVENT_TYPE_META }) {
  const { Icon } = EVENT_TYPE_META[tipo]
  return <Icon size={18} aria-hidden />
}
