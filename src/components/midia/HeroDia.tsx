import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { useNextSchoolDay, useSchoolDay } from '../../hooks/useSchoolDay'
import { conArticulo, daysBetween, formatShort, hora12, todayIso, weekdayLong } from '../../lib/dates'
import { aHora, duracion, nombreDe, type Bloque } from '../../lib/planDia'
import { classesOnly, nowAndNext, type ResolvedSlot } from '../../lib/school'
import { cx } from '../../lib/cx'

interface HeroDiaProps {
  fecha: string
  /** Minuto actual si la fecha es hoy. */
  ahora?: number
  /** Lo que está pasando y lo que sigue en el plan: manda cuando no hay clases. */
  enCurso?: Bloque
  siguiente?: Bloque
  /** Minutos libres que le quedan al día. */
  libre: number
  onVerHorario: () => void
  onIrA: (iso: string) => void
}

/** Lo que va a la derecha: qué pasa ahora, o qué es lo siguiente. */
interface Momento {
  rotulo: string
  nombre: string
  detalle?: string
}

/** «9:45»: en el colegio el am/pm sobra, y con él la línea no cabía en el celular. */
const corta = (hhmm: string) => hora12(hhmm).replace(/ [ap]m$/, '')

const enSalon = (c: ResolvedSlot) => `${corta(c.start)}${c.room ? ` en ${c.room}` : ''}`

/**
 * El Hero de Mi día: qué día del ciclo es, la clase de ahora y la que sigue, sin tener que
 * tocar nada. El anterior solo decía «Colegio, hasta la 1:05» y en la mañana no servía.
 *
 * Un día sin colegio dice cuándo se vuelve y qué toca del plan.
 */
export function HeroDia({ fecha, ahora, enCurso, siguiente, libre, onVerHorario, onIrA }: HeroDiaProps) {
  const { cycle, slots, classes } = useSchoolDay(fecha)
  const vuelta = useNextSchoolDay(fecha)
  const delPlan = momentoDelPlan(enCurso, siguiente, ahora == null)

  if (!cycle.schoolDay) {
    return (
      <Tarjeta
        etiqueta={cycle.reason ?? 'Sin colegio'}
        titulo="Día libre"
        detalle={vuelta ? `Vuelves el ${weekdayLong(vuelta.date)} ${formatShort(vuelta.date)}` : undefined}
        momento={delPlan}
        pie={libre > 0 ? `${duracion(libre)} sin nada puesto` : 'Sin huecos libres'}
        accion={vuelta ? { texto: `Ver Día ${vuelta.cycleDay}`, onClick: () => onIrA(vuelta.date) } : undefined}
      />
    )
  }

  const ultima = classes[classes.length - 1]
  if (!ultima) {
    return <Tarjeta etiqueta="Colegio" titulo={`Día ${cycle.cycleDay}`} detalle="Sin clases en el horario" momento={delPlan} />
  }

  const termino = ahora != null && ahora >= ultima.endMin
  const { current, next } = nowAndNext(slots, ahora ?? 0)
  // Advisory dura diez minutos: como «primera clase» sirve más la primera materia.
  const materias = classes.filter((c) => c.period !== 'Adv')
  const [primera, segunda] = materias.length > 0 ? materias : classes

  let momento: Momento | undefined
  let pie: string | [string, string, string] | undefined
  if (ahora == null) {
    momento = { rotulo: 'Primera clase', nombre: primera.cls.name, detalle: enSalon(primera) }
    pie = segunda && ['Después ', segunda.cls.name, `, ${enSalon(segunda)}`]
  } else if (termino) {
    momento = delPlan
    pie = vuelta ? textoVuelta(fecha, vuelta) : undefined
  } else if (current) {
    momento = {
      rotulo: 'Ahora',
      nombre: current.cls.name,
      detalle: `${current.room ? `${current.room} · ` : ''}hasta ${conArticulo(corta(current.end))}`,
    }
    pie = next ? ['Sigue ', next.cls.name, `, ${enSalon(next)}`] : 'Es la última clase'
  } else if (next) {
    momento = { rotulo: 'Sigue', nombre: next.cls.name, detalle: enSalon(next) }
    pie = `Entras en ${duracion(next.startMin - ahora)}`
  }

  const n = classes.length
  return (
    <Tarjeta
      etiqueta={termino ? 'Colegio terminado' : ahora == null ? 'Colegio' : 'Colegio hoy'}
      viva={ahora != null && !termino}
      titulo={`Día ${cycle.cycleDay}`}
      detalle={`${n} ${n === 1 ? 'clase' : 'clases'}, ${termino ? 'saliste' : 'sales'} a ${conArticulo(hora12(ultima.end))}`}
      momento={momento}
      pie={pie}
      accion={{ texto: 'Ver horario', onClick: onVerHorario }}
    >
      <TiraDeClases clases={classes} ahora={ahora} />
    </Tarjeta>
  )
}

function momentoDelPlan(enCurso: Bloque | undefined, siguiente: Bloque | undefined, otroDia: boolean): Momento | undefined {
  const b = enCurso ?? siguiente
  const nombre = nombreDe(b)
  if (!b || !nombre) return undefined
  return enCurso
    ? { rotulo: 'Ahora', nombre, detalle: `hasta ${conArticulo(corta(aHora(b.hasta % 1440)))}` }
    : { rotulo: otroDia ? 'Empiezas con' : 'Sigue', nombre, detalle: `a ${conArticulo(hora12(aHora(b.desde)))}` }
}

function textoVuelta(fecha: string, vuelta: NonNullable<ReturnType<typeof useNextSchoolDay>>): string {
  const entras = classesOnly(vuelta.slots)[0]
  const cuando = daysBetween(fecha, vuelta.date) === 1 ? (fecha === todayIso() ? 'Mañana' : 'Al otro día') : `El ${weekdayLong(vuelta.date)}`
  return `${cuando} es Día ${vuelta.cycleDay}${entras ? `, entras a ${conArticulo(corta(entras.start))}` : ''}`
}

interface TarjetaProps {
  etiqueta: string
  /** El colegio está pasando: la etiqueta va en lima. */
  viva?: boolean
  titulo: string
  detalle?: string
  momento?: Momento
  /** Una frase; en tres partes, la del medio va resaltada. */
  pie?: string | [string, string, string]
  accion?: { texto: string; onClick: () => void }
  children?: ReactNode
}

function Tarjeta({ etiqueta, viva = false, titulo, detalle, momento, pie, accion, children }: TarjetaProps) {
  return (
    <section
      aria-label="Resumen del día"
      className="flex flex-col gap-4 rounded-3xl border border-line bg-hero-to p-5 pb-3 text-hero-fg shadow-card"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0 shrink-0">
          <p
            className={cx(
              'inline-block rounded-full px-2.5 py-1 text-xs font-semibold',
              viva ? 'bg-brand text-brand-on' : 'bg-hero-fg/10 text-hero-fg',
            )}
          >
            {etiqueta}
          </p>
          <p className="mt-2 text-[30px] font-semibold leading-9 tracking-tight">{titulo}</p>
          {detalle && <p className="mt-0.5 text-caption text-hero-fg/70">{detalle}</p>}
        </div>
        {momento && (
          <div className="min-w-0 text-right">
            <p className="text-caption text-hero-fg/70">{momento.rotulo}</p>
            <p className="line-clamp-3 text-lg font-semibold leading-6 [overflow-wrap:anywhere]">{momento.nombre}</p>
            {momento.detalle && <p className="text-caption text-hero-fg/70">{momento.detalle}</p>}
          </div>
        )}
      </div>

      {children}

      {(pie || accion) && (
        <div className="-mt-2 flex min-h-11 items-center justify-between gap-3 text-caption">
          <p className="min-w-0 truncate text-hero-fg/70">
            {Array.isArray(pie) ? (
              <>
                {pie[0]}
                <b className="font-semibold text-hero-fg">{pie[1]}</b>
                {pie[2]}
              </>
            ) : (
              pie
            )}
          </p>
          {accion && (
            <button
              type="button"
              onClick={accion.onClick}
              className="-mr-2 inline-flex h-11 shrink-0 items-center gap-0.5 rounded-full pl-3 pr-1 font-semibold"
            >
              {accion.texto}
              <ChevronRight size={16} strokeWidth={2.2} aria-hidden />
            </button>
          )}
        </div>
      )}
    </section>
  )
}

/** Las clases como una tira de colores: lo que ya pasó va apagado y la de ahora se va gastando. */
function TiraDeClases({ clases, ahora }: { clases: ResolvedSlot[]; ahora?: number }) {
  return (
    <div className="flex h-2 gap-1" aria-hidden>
      {clases.map((c) => {
        const dura = c.endMin - c.startMin
        const pasado = ahora == null ? 0 : Math.min(1, Math.max(0, (ahora - c.startMin) / dura))
        return (
          <span key={c.period} style={{ flexGrow: dura }} className="relative basis-0 overflow-hidden rounded-full">
            <span className={cx('absolute inset-0 opacity-30', c.color.dot)} />
            <span className={cx('absolute inset-y-0 right-0', c.color.dot)} style={{ width: `${(1 - pasado) * 100}%` }} />
          </span>
        )
      })}
    </div>
  )
}
