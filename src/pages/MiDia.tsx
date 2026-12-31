import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { Agenda } from '../components/midia/Agenda'
import { HeroDia } from '../components/midia/HeroDia'
import { HuecosLibres } from '../components/midia/HuecosLibres'
import { ParaHoy } from '../components/midia/ParaHoy'
import { PlanSheet, type Borrador } from '../components/midia/PlanSheet'
import { MAS_ITEM } from '../components/layout/navItems'
import { DayScheduleSheet } from '../components/inicio/DaySchedule'
import { LoProximo } from '../components/inicio/ResumenInicio'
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
  nowMinutes,
  relativeDay,
  saludo,
  todayIso,
  weekDays,
  weekdayLong,
} from '../lib/dates'
import { diasEnVentana, ocurreEn } from '../lib/eventos'
import { aHora, armarDia, primerHueco, tocaEseDia } from '../lib/planDia'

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
  const { classes, cycle } = useSchoolDay(dia)
  const { events } = useCalendarEvents()
  const { tasks, toggleTask } = useTasks()
  const { all, items, addItem, updateItem, removeItem } = useDayPlan(dia)
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [verHorario, setVerHorario] = useState(false)

  const ahora = esHoy ? minutos : undefined
  const bloques = useMemo(
    () => armarDia({ fecha: dia, clases: classes, eventos: events, items, ahora }),
    [dia, classes, events, items, ahora],
  )

  const todoElDia = events.filter((e) => ocurreEn(e, dia) && (!e.time || e.date !== dia))
  const libre = bloques.reduce((s, b) => (b.tipo === 'libre' ? s + b.hasta - b.desde : s), 0)

  const enCurso = ahora == null ? undefined : bloques.find((b) => b.tipo !== 'libre' && ahora >= b.desde && ahora < b.hasta && !(b.tipo === 'plan' && b.item.done))
  const siguiente = bloques.find((b) => b.tipo !== 'libre' && b.desde > (ahora ?? -1) && !(b.tipo === 'plan' && b.item.done))

  // Pendientes que conviene meter en este día: lo vencido, lo de esta semana y lo urgente.
  const propuestas = useMemo(() => {
    const yaEstan = new Set(items.map((i) => i.taskId).filter(Boolean))
    const tope = addDays(dia, 7)
    return tasks
      // Lo que vence este día ya sale arriba, en la lista del día.
      .filter((t) => !t.done && !yaEstan.has(t.id) && !tocaEseDia(t, dia, hoy))
      .filter((t) => (t.dueDate ? t.dueDate <= tope : t.urgency === 'urgente'))
      .sort(
        (a, b) =>
          (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9') ||
          URGENCY_ORDER.indexOf(a.urgency) - URGENCY_ORDER.indexOf(b.urgency),
      )
  }, [tasks, items, dia, hoy])

  const atrasadas = useMemo(
    () =>
      esHoy ? all.filter((i) => !i.done && i.date < hoy && i.date >= addDays(hoy, -ARRASTRE)) : [],
    [all, esHoy, hoy],
  )

  // Cuántas cosas abiertas tiene cada día de la tira: plan, pendientes y eventos.
  const cosas = useMemo(() => {
    const m = new Map<string, number>()
    const sumar = (d: string) => m.set(d, (m.get(d) ?? 0) + 1)
    const semana = weekDays(dia)
    const planeados = new Set(all.map((i) => i.taskId).filter(Boolean))
    for (const i of all) if (!i.done) sumar(i.date)
    for (const t of tasks) if (!t.done && t.dueDate && !planeados.has(t.id)) sumar(t.dueDate)
    for (const e of events) diasEnVentana(e, semana[0], semana[6]).forEach(sumar)
    return m
  }, [all, tasks, events, dia])

  function elegir(iso: string) {
    // `replace`: moverse por la tira no debe llenar el historial del botón «atrás».
    setParams(iso === hoy ? {} : { d: iso }, { replace: true })
  }

  function nuevo(extra: Partial<Borrador> = {}) {
    setBorrador({ date: dia, title: '', durationMin: 30, ...extra })
  }

  function llenar(desde: number, hasta: number) {
    nuevo({ start: aHora(desde), durationMin: hasta - desde >= 60 ? 60 : 30 })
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
  const conDia = `${weekdayLong(dia)} ${dayNumber(dia)}`
  const titulo = diff === 0 ? `Hoy, ${conDia}` : diff === 1 ? 'Mañana' : mayuscula(conDia)
  const rotulo =
    diff === 0
      ? `${saludo(minutos)}, Juan Diego`
      : diff === 1
        ? `${mayuscula(weekdayLong(dia))}, ${formatShort(dia)}`
        : `${mayuscula(relativeDay(dia, hoy))} · ${formatMonthYear(dia)}`
  const delDia = diff === 0 ? 'hoy' : diff === 1 ? 'mañana' : `el ${weekdayLong(dia)}`

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <header className="flex items-center gap-3 lg:items-end">
        <div className="min-w-0 flex-1">
          <p className="truncate text-caption font-medium text-content-muted lg:text-sm">{rotulo}</p>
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
        {/* Solo en el computador: en el celular está el «+» de la barra, y salían los dos. */}
        <Button variant="primary" size="lg" aria-label="Añadir al día" className="max-lg:hidden" onClick={() => nuevo()}>
          <Plus size={17} aria-hidden />
          Añadir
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
        ocupado={(d) => cosas.has(d)}
        sinClase={(d) => !cycleInfoFor(d, config).schoolDay}
        etiqueta={(d) => {
          const n = cosas.get(d) ?? 0
          return n === 0 ? 'Sin plan' : n === 1 ? '1 cosa' : `${n} cosas`
        }}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6">
        {/* En el celular no va: las mismas cosas salen en la lista del día, los huecos en
            «Ratos libres» y las clases en «Ver horario». */}
        <section aria-label="Horario del día" className="hidden min-w-0 flex-col gap-3 lg:flex">
          {todoElDia.map((e) => (
            <p key={e.id} className="rounded-2xl bg-cat-soft-violet px-4 py-2.5 text-body font-semibold text-content">
              {e.title}
              <span className="ml-2 text-caption font-medium text-cat-violet">Todo el día</span>
            </p>
          ))}
          <Agenda
            bloques={bloques}
            ahora={ahora}
            onHueco={llenar}
            onAbrir={setBorrador}
            onTachar={tachar}
          />
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          <HeroDia
            fecha={dia}
            ahora={ahora}
            enCurso={enCurso}
            siguiente={siguiente}
            libre={libre}
            onVerHorario={() => setVerHorario(true)}
            onIrA={elegir}
          />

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

          <ParaHoy
            key={dia}
            dia={dia}
            titulo={`Para ${delDia}`}
            ahora={ahora}
            items={items}
            events={events}
            tasks={tasks}
            onTachar={tachar}
            onAbrir={setBorrador}
            onTacharPendiente={toggleTask}
            onPlanear={planear}
          />

          <LoProximo despuesDe={dia > hoy ? dia : hoy} />

          <HuecosLibres bloques={bloques} onHueco={llenar} />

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

      <DayScheduleSheet
        open={verHorario}
        onClose={() => setVerHorario(false)}
        date={dia}
        titulo={`Horario ${diff === 0 ? 'de hoy' : diff === 1 ? 'de mañana' : `del ${weekdayLong(dia)}`}`}
        subtitulo={cycle.cycleDay ? `Día ${cycle.cycleDay}` : undefined}
      />
    </div>
  )
}
