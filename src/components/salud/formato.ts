import type { Signo } from './tipos'

/** 455 → "7 h 35 min". */
export function horas(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (m === 60) return `${h + 1} h`
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** 342 → "5:42"; 6310 → "1:45:10". */
export function reloj(seg: number): string {
  const t = Math.round(seg)
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = String(t % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function numero(v: number, decimales = 0): string {
  return v.toLocaleString('es-CO', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
}

/** Los tramos son los que publica Garmin para la preparación y el sueño. */
export function nivelPreparacion(v: number): string {
  if (v >= 95) return 'Óptima'
  if (v >= 75) return 'Alta'
  if (v >= 50) return 'Moderada'
  if (v >= 25) return 'Baja'
  return 'Muy baja'
}

export function nivelSueno(v: number): string {
  if (v >= 90) return 'Excelente'
  if (v >= 80) return 'Bueno'
  if (v >= 60) return 'Aceptable'
  return 'Malo'
}

export function nivelEnergia(v: number): string {
  if (v >= 76) return 'Alta'
  if (v >= 51) return 'Media'
  if (v >= 26) return 'Baja'
  return 'Muy baja'
}

/** También los tramos de Garmin: hasta 25 cuenta como reposo. */
export function nivelEstres(v: number): string {
  if (v >= 76) return 'Alto'
  if (v >= 51) return 'Medio'
  if (v >= 26) return 'Bajo'
  return 'En reposo'
}

/** Una frase corta con qué hacer hoy, sacada solo de la preparación. */
export function consejo(v: number): string {
  if (v >= 75) return 'Tu cuerpo aguanta un entreno fuerte hoy.'
  if (v >= 50) return 'Buen día para un entreno normal, sin exprimirte.'
  if (v >= 25) return 'Mejor algo suave: trote en zona 2 o movilidad.'
  return 'Hoy toca descansar y dormir bien.'
}

export const SIGNO_META: Record<
  Signo['id'],
  { nombre: string; unidad: string; decimales: number; signo?: boolean }
> = {
  vfc: { nombre: 'Variabilidad (VFC)', unidad: 'ms', decimales: 0 },
  reposo: { nombre: 'Pulso en reposo', unidad: 'ppm', decimales: 0 },
  respiracion: { nombre: 'Respiración', unidad: 'rpm', decimales: 1 },
  oxigeno: { nombre: 'Oxígeno en sangre', unidad: '%', decimales: 0 },
  temperatura: { nombre: 'Temperatura de piel', unidad: '°C', decimales: 1, signo: true },
}
