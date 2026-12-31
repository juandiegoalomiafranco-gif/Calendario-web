import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PERSONAL_AREA_META, TASK_KIND_META, type Task } from '../../data/schoolTypes'
import { colorOf } from '../../data/palette'
import { EVENT_TYPE_META, type CalendarEvent } from '../../hooks/useCalendarEvents'
import type { DayPlanItem } from '../../hooks/useDayPlan'
import { useSchoolSetup } from '../../hooks/useSchool'
import { hora12, relativeDay, todayIso, toMinutes } from '../../lib/dates'
import { ocurreEn } from '../../lib/eventos'
import { duracion, tocaEseDia } from '../../lib/planDia'
import { cx } from '../../lib/cx'
import { CasillaHecho } from './CasillaHecho'

/** Más pendientes que estos ya es la pantalla de Pendientes. */
const MAX_PENDIENTES = 6

interface ParaHoyProps {
  dia: string
  titulo: string
  ahora?: number
  items: DayPlanItem[]
  events: CalendarEvent[]
  tasks: Task[]
  onTachar: (item: DayPlanItem) => void
  onAbrir: (item: DayPlanItem) => void
  onTacharPendiente: (id: string) => void
  /** Ponerle hora a un pendiente. */
  onPlanear: (t: Task) => void
}

interface Fila {
  id: string
  /** Minuto por el que se ordena. */
  orden: number
  hecho?: boolean
  nodo: ReactNode
}

/**
 * Todo lo del día en una sola lista: lo que decidió hacer, los pendientes que vencen y los
 * eventos. Lo que no tiene hora va donde está el reloj: después de lo que ya pasó y antes
 * de lo que falta, que es cuando se puede hacer.
 */
export function ParaHoy({
  dia,
  titulo,
  ahora,
  items,
  events,
  tasks,
  onTachar,
  onAbrir,
  onTacharPendiente,
  onPlanear,
}: ParaHoyProps) {
  const hoy = todayIso()
  const { setup } = useSchoolSetup()
  // Lo vencido que se tacha se queda a la vista, tachado: si se fuera al instante no se
  // vería qué se tocó.
  const [recienHechos, setRecienHechos] = useState<ReadonlySet<string>>(() => new Set())

  const pendientes = useMemo(() => {
    // Un pendiente con hora ya sale como cosa del plan: aquí saldría dos veces.
    const enElPlan = new Set(items.map((i) => i.taskId).filter(Boolean))
    return tasks
      .filter((t) => !enElPlan.has(t.id) && (tocaEseDia(t, dia, hoy) || (dia === hoy && recienHechos.has(t.id))))
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  }, [tasks, items, dia, hoy, recienHechos])

  const sinHora = ahora ?? 1440
  const filas: Fila[] = [
    ...events
      .filter((e) => ocurreEn(e, dia))
      .map((e): Fila => {
        // En los días siguientes de un evento largo la hora de inicio ya no aplica.
        const hora = e.date === dia ? e.time : undefined
        return { id: `e-${e.id}`, orden: hora ? toMinutes(hora) : -1, nodo: <FilaEvento evento={e} dia={dia} hora={hora} ahora={ahora} /> }
      }),
    ...items.map((i): Fila => {
      const desde = i.start ? toMinutes(i.start) : undefined
      const vivo = !i.done && ahora != null && desde != null && ahora >= desde && ahora < desde + i.durationMin
      return {
        id: `i-${i.id}`,
        orden: desde ?? sinHora,
        hecho: i.done,
        nodo: (
          <FilaMarcable
            hecho={i.done}
            titulo={i.title}
            detalle={`${i.start ? hora12(i.start) : 'En cualquier momento'} · ${duracion(i.durationMin)}`}
            chip={vivo ? { texto: 'Ahora', tono: 'bg-brand text-brand-on' } : undefined}
            onTachar={() => onTachar(i)}
            onAbrir={() => onAbrir(i)}
            accion="Editar"
          />
        ),
      }
    }),
    ...pendientes.slice(0, MAX_PENDIENTES).map((t): Fila => {
      const vencido = !!t.dueDate && t.dueDate < hoy
      const area = PERSONAL_AREA_META[t.area ?? 'otro'] ?? PERSONAL_AREA_META.otro
      const tipo = (TASK_KIND_META[t.kind] ?? TASK_KIND_META.tarea).label
      return {
        id: `t-${t.id}`,
        orden: sinHora,
        hecho: t.done,
        nodo: (
          <FilaMarcable
            hecho={t.done}
            titulo={t.title}
            detalle={
              // Cuánto lleva vencido va aquí y no en la etiqueta: al lado no dejaba leer el título.
              vencido && !t.done
                ? `${t.scope === 'personal' ? area.label : tipo} · venció ${relativeDay(t.dueDate!, hoy)}`
                : t.scope === 'personal'
                  ? `Pendiente · ${area.label}`
                  : `${tipo} · ${(t.classCode && setup.classes[t.classCode]?.name) || 'Colegio'}`
            }
            chip={
              t.done
                ? undefined
                : vencido
                  ? { texto: 'Vencido', tono: 'bg-danger-soft text-danger' }
                  : dia === hoy
                    ? { texto: 'Hoy', tono: 'bg-danger-soft text-danger' }
                    : undefined
            }
            onTachar={() => {
              if (!t.done) setRecienHechos((s) => new Set(s).add(t.id))
              onTacharPendiente(t.id)
            }}
            onAbrir={() => onPlanear(t)}
            accion="Ponerle hora a"
          />
        ),
      }
    }),
  ].sort((a, b) => a.orden - b.orden)

  const marcables = filas.filter((f) => f.hecho != null)
  const hechas = marcables.filter((f) => f.hecho).length
  const deMas = pendientes.length - MAX_PENDIENTES

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-section text-content">{titulo}</h2>
        {marcables.length > 0 && (
          <p className="tabular text-caption font-semibold text-content-muted">
            {hechas} de {marcables.length} {marcables.length === 1 ? 'hecha' : 'hechas'}
          </p>
        )}
      </div>
      {filas.length === 0 ? (
        <p className="rounded-[22px] border border-dashed border-line-strong p-5 text-center text-body text-content-muted">
          Nada puesto para este día.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-surface">
          {filas.map((f) => (
            <li key={f.id}>{f.nodo}</li>
          ))}
        </ul>
      )}
      {deMas > 0 && (
        <Link
          to="/pendientes"
          className="-my-1 inline-flex min-h-11 items-center self-start text-caption font-semibold text-content-muted hover:text-content"
        >
          Y {deMas} más en Pendientes
        </Link>
      )}
    </section>
  )
}

function FilaMarcable({
  hecho,
  titulo,
  detalle,
  chip,
  onTachar,
  onAbrir,
  accion,
}: {
  hecho: boolean
  titulo: string
  detalle: string
  chip?: { texto: string; tono: string }
  onTachar: () => void
  onAbrir: () => void
  accion: string
}) {
  return (
    <div className="flex min-h-16 items-center gap-3 px-3.5">
      <CasillaHecho hecho={hecho} titulo={titulo} onClick={onTachar} />
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`${accion} ${titulo}`}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
      >
        <span className="min-w-0 flex-1">
          <span
            className={cx(
              'line-clamp-2 text-body',
              hecho ? 'font-medium text-content-muted line-through' : 'font-semibold text-content',
            )}
          >
            {titulo}
          </span>
          <span className="block truncate text-caption text-content-muted">{detalle}</span>
        </span>
        {chip && <span className={cx('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', chip.tono)}>{chip.texto}</span>}
      </button>
    </div>
  )
}

function FilaEvento({ evento, dia, hora, ahora }: { evento: CalendarEvent; dia: string; hora?: string; ahora?: number }) {
  const { Icon, color } = EVENT_TYPE_META[evento.type]
  const unDia = !evento.endDate || evento.endDate <= evento.date
  const fin = hora && unDia ? evento.endTime : undefined
  const vivo = ahora != null && !!hora && !!fin && ahora >= toMinutes(hora) && ahora < toMinutes(fin)
  const cuando = !hora ? 'Todo el día' : fin ? `${hora12(hora)} a ${hora12(fin)}` : hora12(hora)
  return (
    <Link to={`/calendario?d=${dia}`} className="flex min-h-16 items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-2">
      {/* Del ancho de la casilla de tachar, para que los títulos queden en la misma línea. */}
      <span className={cx('mx-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full', colorOf(color.key).soft)}>
        <Icon size={13} strokeWidth={2.2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-body font-semibold text-content">{evento.title}</span>
        <span className="block truncate text-caption text-content-muted">
          {[cuando, evento.location].filter(Boolean).join(' · ')}
        </span>
      </span>
      {vivo && <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-brand-on">Ahora</span>}
    </Link>
  )
}
