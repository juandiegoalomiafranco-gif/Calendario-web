import type { Task } from '../data/schoolTypes'
import type { CalendarEvent } from '../hooks/useCalendarEvents'
import type { DayPlanItem } from '../hooks/useDayPlan'
import { toMinutes } from './dates'
import { ocurreEn } from './eventos'
import type { ResolvedSlot } from './school'

/** El día que se planea: antes de las 6 am y después de las 10 pm no hay huecos que ofrecer. */
const DESDE = 6 * 60
const HASTA = 22 * 60
/** Un hueco más corto que esto no da para nada: no se muestra. */
const HUECO_MINIMO = 20
/** Lo que dura un evento sin hora de fin, solo para calcular los huecos. */
const EVENTO_SIN_FIN = 60

export type Bloque =
  | { tipo: 'colegio'; id: string; desde: number; hasta: number; clases: ResolvedSlot[] }
  | { tipo: 'evento'; id: string; desde: number; hasta: number; evento: CalendarEvent }
  | { tipo: 'plan'; id: string; desde: number; hasta: number; item: DayPlanItem }
  | { tipo: 'libre'; id: string; desde: number; hasta: number }

/** "15:30" con el cero delante: el campo de hora del navegador no acepta "8:10". */
export function aHora(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

/** 95 → «1 h 35 min». */
export function duracion(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '0 min'
}

interface Entrada {
  fecha: string
  clases: ResolvedSlot[]
  eventos: CalendarEvent[]
  items: DayPlanItem[]
  /** Minuto actual si la fecha es hoy; los huecos que ya pasaron no se ofrecen. */
  ahora?: number
}

/**
 * El día en orden: el colegio como un solo bloque, los eventos con hora, lo planeado y,
 * entre medias, los huecos libres. Dos cosas a la misma hora salen las dos: la app no
 * decide por él cuál sobra.
 */
export function armarDia({ fecha, clases, eventos, items, ahora }: Entrada): Bloque[] {
  const bloques: Bloque[] = []

  if (clases.length > 0) {
    bloques.push({
      tipo: 'colegio',
      id: 'colegio',
      desde: Math.min(...clases.map((c) => c.startMin)),
      hasta: Math.max(...clases.map((c) => c.endMin)),
      clases,
    })
  }
  for (const e of eventos) {
    // En los días siguientes de un evento largo la hora de inicio ya no aplica.
    if (!e.time || e.date !== fecha || !ocurreEn(e, fecha)) continue
    const desde = toMinutes(e.time)
    const unDia = !e.endDate || e.endDate <= e.date
    const fin = e.endTime && unDia ? toMinutes(e.endTime) : desde + EVENTO_SIN_FIN
    bloques.push({ tipo: 'evento', id: e.id, desde, hasta: Math.max(fin, desde), evento: e })
  }
  for (const item of items) {
    if (!item.start) continue
    const desde = toMinutes(item.start)
    bloques.push({ tipo: 'plan', id: item.id, desde, hasta: desde + item.durationMin, item })
  }
  bloques.sort((a, b) => a.desde - b.desde || a.hasta - b.hasta)

  // Los huecos: lo que queda entre lo ocupado. A la hora actual se le redondea a 5.
  const inicio = ahora == null ? DESDE : Math.max(DESDE, Math.ceil(ahora / 5) * 5)
  const salida: Bloque[] = []
  let libreDesde = inicio
  const hueco = (hasta: number) => {
    const fin = Math.min(hasta, HASTA)
    if (fin - libreDesde >= HUECO_MINIMO) {
      salida.push({ tipo: 'libre', id: `libre-${libreDesde}`, desde: libreDesde, hasta: fin })
    }
  }
  for (const b of bloques) {
    hueco(b.desde)
    salida.push(b)
    libreDesde = Math.max(libreDesde, b.hasta)
  }
  hueco(HASTA)
  return salida
}

/** Dónde cabe algo de esa duración, para proponer la hora. */
export function primerHueco(bloques: Bloque[], minutos: number): number | undefined {
  return bloques.find((b) => b.tipo === 'libre' && b.hasta - b.desde >= minutos)?.desde
}

/** Cómo se llama lo que ocupa ese rato; los huecos no tienen nombre. */
export function nombreDe(b: Bloque | undefined): string | undefined {
  if (!b || b.tipo === 'libre') return undefined
  if (b.tipo === 'colegio') return 'Colegio'
  return b.tipo === 'evento' ? b.evento.title : b.item.title
}

/** ¿Este pendiente toca ese día? Lo vencido se arrastra a hoy hasta que se haga. */
export function tocaEseDia(t: Task, dia: string, hoy: string): boolean {
  return t.dueDate === dia || (dia === hoy && !!t.dueDate && t.dueDate < hoy && !t.done)
}
