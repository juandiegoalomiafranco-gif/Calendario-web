import { isHoliday } from '../data/holidays'
import type { SchoolConfig } from '../data/schoolTypes'
import { nextSchoolDay } from './cycle'
import {
  addDays,
  dayNumber,
  daysBetween,
  formatDayMonth,
  formatShort,
  isWeekend,
  WEEKDAY_SHORT,
  weekdayIndex,
} from './dates'

/** Siguiente día que no es fin de semana ni festivo, después de esa fecha. */
function siguienteHabil(iso: string): string {
  let d = addDays(iso, 1)
  while (isWeekend(d) || isHoliday(d)) d = addDays(d, 1)
  return d
}

/** Los tres días que se ofrecen a un toque para lo que siempre lleva fecha. */
export function diasDelPlan(hoy: string): string[] {
  const manana = addDays(hoy, 1)
  return [hoy, manana, siguienteHabil(manana)]
}

/**
 * Los dos días que se ofrecen, junto a «Sin fecha», para un pendiente. En lo del colegio
 * el segundo es el próximo día con clases: un viernes, una tarea casi nunca es para el
 * sábado.
 */
export function diasDelPendiente(hoy: string, colegio?: SchoolConfig): string[] {
  const manana = addDays(hoy, 1)
  return [hoy, colegio ? (nextSchoolDay(hoy, colegio)?.date ?? manana) : manana]
}

/** «Hoy», «Mañana», «Lun 4» esta semana y «12 ene» más lejos: lo que cabe en un botón. */
export function fechaCorta(iso: string, hoy: string): string {
  const dif = daysBetween(hoy, iso)
  if (dif === 0) return 'Hoy'
  if (dif === 1) return 'Mañana'
  if (Math.abs(dif) >= 7) return formatShort(iso)
  const dia = WEEKDAY_SHORT[weekdayIndex(iso)]
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${dayNumber(iso)}`
}

/** «para hoy», «para mañana», «para el 12 de enero»: el final del aviso de guardado. */
export function paraCuando(iso: string, hoy: string): string {
  const dif = daysBetween(hoy, iso)
  if (dif === 0) return 'para hoy'
  if (dif === 1) return 'para mañana'
  return `para el ${formatDayMonth(iso)}`
}
