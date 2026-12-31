import type { DatosSalud, DiaValor, Entreno } from '../components/salud/tipos'
import { addDays, daysBetween, weekDays } from '../lib/dates'

/** Vaivén fijo entre −1 y 1: la muestra sale igual cada vez que se abre. */
const onda = (i: number, a = 1) => Math.sin(i * 1.7 * a) * 0.6 + Math.sin(i * 0.43 + a) * 0.4

/** Una vuelta inventada alrededor de 0,0 (en medio del mar): no es ningún sitio real. */
const RUTA: [number, number][] = Array.from({ length: 80 }, (_, i) => {
  const a = (i / 79) * Math.PI * 1.94
  const r = 0.008 + Math.sin(a * 3) * 0.0016 + Math.cos(a * 5) * 0.0009
  return [Math.sin(a) * r * 0.62, Math.cos(a) * r * 1.35]
})

/**
 * Datos INVENTADOS para diseñar y revisar la pantalla de Salud sin el reloj conectado.
 * Solo los usa `/salud-muestra`, que lo avisa arriba. No son de nadie.
 */
export function saludMuestra(hoy: string, dia = hoy): DatosSalud {
  const atras = daysBetween(dia, hoy)
  // El mismo día inventado, algo movido, para que al tocar la tira se vea cambiar.
  const mover = (v: number, cuanto: number) => (atras ? Math.round(v + onda(atras) * cuanto) : v)
  const serie = (base: number, vaiven: number, a: number, subida = 0, decimales = 0): DiaValor[] =>
    Array.from({ length: 90 }, (_, i) => ({
      fecha: addDays(hoy, i - 89),
      // Un par de noches sin reloj, para ver que la línea se corta.
      valor: i === 71 || i === 72 ? null : Number((base + onda(i, a) * vaiven + (subida * i) / 89).toFixed(decimales)),
    }))
  const fijarHoy = (s: DiaValor[], valor: number) =>
    [...s.slice(0, -1), { fecha: hoy, valor }].filter((d) => d.fecha <= dia)
  const semana = weekDays(dia)
  const cargas = [62, 118, 74, 0, 96, 142, 30]
  const kms = [5.2, 0, 6.02, 0, 7.4, 12.1, 0]

  return {
    fecha: dia,
    actualizado: '8:52',
    preparacion: mover(78, 22),
    factores: [
      { nombre: 'Sueño', valor: 82 },
      { nombre: 'Recuperación', valor: 91 },
      { nombre: 'VFC', valor: 74 },
      { nombre: 'Carga', valor: 58 },
      { nombre: 'Estrés', valor: 80 },
      { nombre: 'Últimas noches', valor: 67 },
    ],
    energia: mover(64, 24),
    estres: mover(24, 14),
    sueno: {
      puntaje: mover(82, 14),
      minutos: 455,
      necesidad: 490,
      desde: '23:05',
      hasta: '6:52',
      fases: { despierto: 12, rem: 98, ligero: 269, profundo: 88 },
      tramos: [
        { fase: 'ligero', minutos: 28 },
        { fase: 'profundo', minutos: 42 },
        { fase: 'ligero', minutos: 36 },
        { fase: 'rem', minutos: 14 },
        { fase: 'ligero', minutos: 44 },
        { fase: 'profundo', minutos: 31 },
        { fase: 'despierto', minutos: 5 },
        { fase: 'ligero', minutos: 48 },
        { fase: 'rem', minutos: 27 },
        { fase: 'ligero', minutos: 52 },
        { fase: 'profundo', minutos: 15 },
        { fase: 'ligero', minutos: 33 },
        { fase: 'rem', minutos: 36 },
        { fase: 'despierto', minutos: 7 },
        { fase: 'ligero', minutos: 28 },
        { fase: 'rem', minutos: 21 },
      ],
    },
    signos: [
      { id: 'vfc', valor: 68, normal: { min: 58, max: 79 } },
      { id: 'reposo', valor: 49, normal: { min: 46, max: 52 } },
      { id: 'respiracion', valor: 14.2, normal: { min: 13, max: 15.5 } },
      { id: 'oxigeno', valor: 94, normal: { min: 95, max: 99 } },
      { id: 'temperatura', valor: 0.2, normal: { min: -0.5, max: 0.5 } },
    ],
    curvaEnergia: Array.from({ length: 37 }, (_, i) => ({
      minuto: i * 15,
      valor: Math.round(i <= 27 ? 28 + i * 2.2 : 87 - (i - 27) * 2.55),
    })),
    curvaEstres: Array.from({ length: 37 }, (_, i) => ({
      minuto: i * 15,
      valor: i === 29 || i === 30 ? null : Math.round((i < 28 ? 16 : 38) + onda(i) * 11),
    })),
    pasos: { valor: mover(8420, 3900), meta: 10000 },
    calorias: { activas: 612, total: 2140 },
    pisos: { valor: 12, meta: 10 },
    intensidad: { valor: 118, meta: 150 },
    nutricion: {
      kcal: 1640,
      meta: 2600,
      proteina: { g: 98, meta: 140 },
      carbos: { g: 187, meta: 320 },
      grasa: { g: 52, meta: 80 },
    },
    entrenos: [
      {
        id: 'm1',
        fecha: hoy,
        hora: '7:04',
        titulo: 'Trote suave',
        tipo: 'running-easy',
        minutos: 38,
        km: 6.02,
        ritmo: 378,
        fcMedia: 146,
        fcMax: 168,
        calorias: 431,
        desnivel: 42,
        aerobico: 3.1,
        anaerobico: 0.4,
        zonas: [4, 21, 10, 3, 0],
        parciales: [392, 384, 381, 376, 372, 361],
        ruta: RUTA,
      },
      {
        id: 'm2',
        fecha: addDays(hoy, -1),
        hora: '17:30',
        titulo: 'Fuerza: tren superior y core',
        tipo: 'crossfit',
        minutos: 64,
        fcMedia: 118,
        fcMax: 156,
        aerobico: 2.2,
        calorias: 388,
        zonas: [31, 22, 9, 2, 0],
      },
      {
        id: 'm3',
        fecha: addDays(hoy, -2),
        hora: '6:50',
        titulo: 'Trote con cuestas',
        tipo: 'running-easy',
        minutos: 34,
        km: 5.2,
        ritmo: 392,
        fcMedia: 151,
        fcMax: 174,
        calorias: 402,
        aerobico: 3.4,
      },
    ].filter((e) => e.fecha <= dia) as Entreno[],
    distanciaSemana: { dias: semana.map((fecha, i) => ({ fecha, valor: fecha > dia ? null : kms[i] })), meta: 25 },
    cargaSemana: {
      dias: semana.map((fecha, i) => ({ fecha, valor: fecha > dia ? null : cargas[i] })),
      optimo: { min: 420, max: 640 },
    },
    vo2max: 53,
    predicciones: [
      { distancia: '5 km', segundos: 1398 },
      { distancia: '10 km', segundos: 2935 },
      { distancia: 'Media maratón', segundos: 6610 },
    ],
    historia: {
      sueno: fijarHoy(serie(440, 58, 1), 455),
      vfc: fijarHoy(serie(64, 9, 1.3, 5), 68),
      reposo: fijarHoy(serie(51, 2.6, 0.8, -2), 49),
      preparacion: fijarHoy(serie(66, 19, 1.1), 78),
      vo2max: fijarHoy(serie(51, 0.4, 0.2, 2, 1), 53),
      peso: serie(70.9, 0.35, 0.5, -0.9, 1)
        .map((d, i) => (i % 3 === 2 ? d : { ...d, valor: null }))
        .filter((d) => d.fecha <= dia),
    },
  }
}
