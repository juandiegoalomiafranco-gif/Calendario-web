import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { Agenda } from '../components/midia/Agenda'
import { CasillaHecho } from '../components/midia/CasillaHecho'
import { PlanSheet, type Borrador } from '../components/midia/PlanSheet'
import { MAS_ITEM } from '../components/layout/navItems'
import { WeekStrip } from '../components/inicio/WeekStrip'
import { Button } from '../components/ui/Button'
import { TASK_KIND_META, URGENCY_META, URGENCY_ORDER, type Task } from '../data/schoolTypes'
import { useCalendarEvents } from '../hooks/useCalendarEvents'
import { useDayPlan, type DayPlanItem } from '../hooks/useDayPlan'
import { useSchoolConfig, useTasks } from '../hooks/useSchool'
import { useSchoolDay } from '../hooks/useSchoolDay'
import { cycleInfoFor } from '../lib/cycle'
import { cx } from '../lib/cx'
import {
  addDays,
  daysBetween,
  dayNumber,
  esFechaIso,
  formatMonthYear,
  formatShort,
  hora12,
  nowMinutes,
  relativeDay,
  todayIso,
  weekdayLong,
} from '../lib/dates'
import { ocurreEn } from '../lib/eventos'
import { aHora, armarDia, duracion, primerHueco } from '../lib/planDia'

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Cuántos días hacia atrás se buscan cosas sin hacer. */
const ARRASTRE = 7
/** Cuántos pendientes se proponen: más que esto ya es la pantalla de Pendientes. */
const PROPUESTAS = 6

/** Hora actual, refrescada cada medio minuto para que «Ahora» se mueva solo. */
function useReloj() {
  const [min, setMin] = useState(() => nowMinutes())
  useEffect(() => {
    const id = setInterval(() => setMin(nowMinutes()), 30_000)
    return () => clearInterval(id)
  }, [])
  return min
}

/**
 * Mi día: el plan de un día. Junta lo que ya está fijo (el colegio y los eventos) con lo
 * que él decide hacer, y enseña los huecos libres para llenarlos con un toque.
 */
export function MiDia() {
  const hoy = todayIso()
  const minutos = useReloj()
  const [params, setParams] = useSearchParams()
  const pedido = params.get('d')
  const dia = esFechaIso(pedido) ? pedido : hoy
  const esHoy = dia === hoy

  const { config } = useSchoolConfig()
  const { classes } = useSchoolDay(dia)
  const { events } = useCalendarEvents()
  const { tasks, toggleTask } = useTasks()
  const { all, items, addItem, updateItem, removeItem } = useDayPlan(dia)
  const [borrador, setBorrador] = useState<Borrador | null>(null)

  const ahora = esHoy ? minutos : undefined
  const bloques = useMemo(
    () => armarDia({ fecha: dia, clases: classes, eventos: events, items, ahora }),
    [dia, classes, events, items, ahora],
  )

  const sinHora = items.filter((i) => !i.start)
  const todoElDia = events.filter((e) => ocurreEn(e, dia) && (!e.time || e.date !== dia))
  const hechas = items.filter((i) => i.done).length
  const libre = bloques.reduce((s, b) => (b.tipo === 'libre' ? s + b.hasta - b.desde : s), 0)

  const enCurso = ahora == null ? undefined : bloques.find((b) => b.tipo !== 'libre' && ahora >= b.desde && ahora < b.hasta && !(b.tipo === 'plan' && b.item.done))
  const siguiente = bloques.find((b) => b.tipo !== 'libre' && b.desde > (ahora ?? -1) && !(b.tipo === 'plan' && b.item.done))

  // Pendientes que conviene meter en este día: lo vencido, lo de esta semana y lo urgente.
  const propuestas = useMemo(() => {
    const yaEstan = new Set(items.map((i) => i.taskId).filter(Boolean))
    const tope = addDays(dia, 7)
    return tasks
      .filter((t) => !t.done && !yaEstan.has(t.id))
      .filter((t) => (t.dueDate ? t.dueDate <= tope : t.urgency === 'urgente'))
      .sort(
        (a, b) =>
          (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9') ||
          URGENCY_ORDER.indexOf(a.urgency) - URGENCY_ORDER.indexOf(b.urgency),
      )
  }, [tasks, items, dia])

  const atrasadas = useMemo(
    () =>
      esHoy ? all.filter((i) => !i.done && i.date < hoy && i.date >= addDays(hoy, -ARRASTRE)) : [],
    [all, esHoy, hoy],
  )

  function elegir(iso: string) {
    // `replace`: moverse por la tira no debe llenar el historial del botón «atrás».
    setParams(iso === hoy ? {} : { d: iso }, { replace: true })
  }

  function nuevo(extra: Partial<Borrador> = {}) {
    setBorrador({ date: dia, title: '', durationMin: 30, ...extra })
  }

  function planear(t: Task) {
    const durationMin = t.kind === 'examen' ? 60 : 45
    const hueco = primerHueco(bloques, durationMin)
    nuevo({ title: t.title, taskId: t.id, durationMin, start: hueco == null ? undefined : aHora(hueco) })
  }

  function guardar(b: Borrador) {
    if (b.id) updateItem({ ...b, id: b.id, done: b.done ?? false })
    else addItem(b)
  }

  function tachar(item: DayPlanItem) {
    updateItem({ ...item, done: !item.done })
    // Es la misma cosa en dos sitios: si salió de un pendiente, se tacha también allá.
    const t = item.taskId ? tasks.find((x) => x.id === item.taskId) : undefined
    if (t && t.done === item.done) toggleTask(t.id)
  }

  const diff = daysBetween(hoy, dia)
  const titulo =
    diff === 0 ? 'Mi día' : diff === 1 ? 'Mañana' : `${mayuscula(weekdayLong(dia))} ${dayNumber(dia)}`

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <header className="flex items-center gap-3 lg:items-end">
        <div className="min-w-0 flex-1">
          <p className="truncate text-caption font-medium text-content-muted lg:text-sm">
            {/* En el celular va corta: con el mes y el año se partía en dos líneas. */}
            <span className="lg:hidden">{mayuscula(weekdayLong(dia))}, {formatShort(dia)}</span>
            <span className="hidden lg:inline">
              {mayuscula(weekdayLong(dia))} {dayNumber(dia)} · {formatMonthYear(dia)}
            </span>
          </p>
          <h1 className="truncate text-title text-content lg:text-[32px] lg:leading-[38px]">{titulo}</h1>
        </div>
        {!esHoy && (
          <button
            type="button"
            onClick={() => elegir(hoy)}
            className="h-11 shrink-0 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-content transition-colors hover:bg-surface-2"
          >
            Hoy
          </button>
        )}
        {/* En otro día sale también «Hoy»: en el celular el texto ya no cabe con el título. */}
        <Button
          variant="primary"
          size="lg"
          aria-label="Añadir al día"
          className={cx(!esHoy && 'max-lg:w-12 max-lg:justify-center max-lg:px-0')}
          onClick={() => nuevo()}
        >
          <Plus size={17} aria-hidden />
          <span className={cx(!esHoy && 'max-lg:hidden')}>Añadir</span>
        </Button>
        <Link
          to={MAS_ITEM.to}
          aria-label={MAS_ITEM.label}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-content lg:hidden"
        >
          <MAS_ITEM.Icon size={19} aria-hidden />
        </Link>
      </header>

      <WeekStrip
        selected={dia}
        today={hoy}
        onSelect={elegir}
        ocupado={(d) => all.some((i) => i.date === d && !i.done)}
        sinClase={(d) => !cycleInfoFor(d, config).schoolDay}
        etiqueta={(d) => {
          const n = all.filter((i) => i.date === d).length
          return n === 0 ? 'Sin plan' : n === 1 ? '1 cosa' : `${n} cosas`
        }}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-6">
        {/* Resumen: en el celular va primero; en el computador, arriba a la derecha. */}
        <section className="flex flex-col gap-4 rounded-3xl border border-line bg-hero-to p-5 text-hero-fg shadow-card lg:col-start-2 lg:row-start-1">
          <div>
            <p className="text-caption text-hero-fg/65">
              {enCurso
                ? `Ahora, hasta las ${hora12(aHora(enCurso.hasta % 1440))}`
                : siguiente
                  ? `${esHoy ? 'Después' : 'Empieza'}, a las ${hora12(aHora(siguiente.desde))}`
                  : 'Nada más con hora'}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xl font-semibold leading-7">
              {nombreDe(enCurso ?? siguiente) ?? (libre > 0 ? 'Tienes el resto libre' : 'Día terminado')}
            </p>
            {enCurso && siguiente && (
              <p className="mt-1 truncate text-caption text-hero-fg/65">
                Luego {nombreDe(siguiente)}, a las {hora12(aHora(siguiente.desde))}
              </p>
            )}
          </div>
          <div className="flex items-end justify-between gap-4 text-caption">
            {items.length > 0 ? (
              <span>
                <b className="tabular text-lg font-semibold">{hechas}</b>
                <span className="text-hero-fg/65"> de {items.length} hechas</span>
              </span>
            ) : (
              <span className="text-hero-fg/65">Sin nada planeado</span>
            )}
            <span className="text-hero-fg/65">{duracion(libre)} libres</span>
          </div>
          {/* Sin plan no hay avance que medir: una barra vacía con «0 de 0» parecía un error. */}
          {items.length > 0 && (
            <div className="-mt-2 h-1.5 overflow-hidden rounded-full bg-hero-fg/15" aria-hidden>
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-300"
                style={{ width: `${(hechas / items.length) * 100}%` }}
              />
            </div>
          )}
        </section>

        <section aria-label="Horario del día" className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {todoElDia.map((e) => (
            <p key={e.id} className="rounded-2xl bg-cat-soft-violet px-4 py-2.5 text-body font-semibold text-content">
              {e.title}
              <span className="ml-2 text-caption font-medium text-cat-violet">Todo el día</span>
            </p>
          ))}
          <Agenda
            bloques={bloques}
            ahora={ahora}
            onHueco={(desde, hasta) =>
              nuevo({ start: aHora(desde), durationMin: hasta - desde >= 60 ? 60 : 30 })
            }
            onAbrir={setBorrador}
            onTachar={tachar}
          />
        </section>

        <div className="flex min-w-0 flex-col gap-5 lg:col-start-2 lg:row-start-2">
          {atrasadas.length > 0 && (
            <div className="flex items-center gap-3 rounded-3xl bg-warn-soft p-4">
              <p className="min-w-0 flex-1 text-body text-content">
                {atrasadas.length === 1
                  ? `Quedó sin hacer «${atrasadas[0].title}».`
                  : `Quedaron ${atrasadas.length} cosas sin hacer esta semana.`}
              </p>
              <Button
                variant="primary"
                // Pierden la hora: la de ayer casi nunca sirve hoy, y así no chocan.
                onClick={() => atrasadas.forEach((i) => updateItem({ ...i, date: hoy, start: undefined }))}
              >
                Pasar a hoy
              </Button>
            </div>
          )}

          {sinHora.length > 0 && (
            <section className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-5">
              <h2 className="mb-1 text-section text-content">En cualquier momento</h2>
              {sinHora.map((i) => (
                <div key={i.id} className="flex min-h-11 items-center gap-3">
                  <CasillaHecho hecho={i.done} titulo={i.title} onClick={() => tachar(i)} />
                  <button
                    type="button"
                    onClick={() => setBorrador(i)}
                    className={cx(
                      'min-w-0 flex-1 truncate text-left text-body',
                      i.done ? 'text-content-muted line-through' : 'font-semibold text-content',
                    )}
                  >
                    {i.title}
                  </button>
                  <span className="shrink-0 text-caption text-content-muted">{duracion(i.durationMin)}</span>
                </div>
              ))}
            </section>
          )}

          <section className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-5">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <h2 className="text-section text-content">Por planear</h2>
              <Link to="/pendientes" className="-my-3 inline-flex min-h-11 items-center text-caption font-semibold text-content-muted hover:text-content">
                Ver todos
              </Link>
            </div>
            {propuestas.length === 0 && (
              <p className="text-body text-content-muted">No hay pendientes para estos días.</p>
            )}
            {propuestas.slice(0, PROPUESTAS).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => planear(t)}
                className="group flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-3"
              >
                <span className={cx('h-8 w-1 shrink-0 rounded-full', (URGENCY_META[t.urgency] ?? URGENCY_META.normal).color.dot)} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-body font-semibold text-content">{t.title}</span>
                  <span className={cx('block text-caption', t.dueDate && t.dueDate < hoy ? 'text-danger' : 'text-content-muted')}>
                    {[
                      t.scope === 'colegio' ? (TASK_KIND_META[t.kind] ?? TASK_KIND_META.tarea).label : 'Personal',
                      t.dueDate && (t.dueDate < hoy ? `venció ${relativeDay(t.dueDate)}` : relativeDay(t.dueDate)),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <ArrowRight size={17} className="shrink-0 text-content-muted" aria-hidden />
                <span className="sr-only">Ponerlo en el día</span>
              </button>
            ))}
            {propuestas.length > PROPUESTAS && (
              <p className="text-caption text-content-muted">Y {propuestas.length - PROPUESTAS} más en Pendientes.</p>
            )}
          </section>
        </div>
      </div>

      <PlanSheet
        borrador={borrador}
        onClose={() => setBorrador(null)}
        onSave={guardar}
        onRemove={removeItem}
      />
    </div>
  )
}

function nombreDe(b: ReturnType<typeof armarDia>[number] | undefined): string | undefined {
  if (!b || b.tipo === 'libre') return undefined
  if (b.tipo === 'colegio') return 'Colegio'
  return b.tipo === 'evento' ? b.evento.title : b.item.title
}
