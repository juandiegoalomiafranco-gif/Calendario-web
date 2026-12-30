import type { SessionType } from '../../data/types'

/**
 * Lo que la pantalla de Salud sabe pintar.
 *
 * Es independiente de Garmin a propósito: quien traiga los datos los convierte a esta
 * forma y las piezas no se enteran de dónde vienen. Casi todo es opcional porque el reloj
 * no siempre manda todo (una noche sin reloj, un día sin entreno): lo que falta no se
 * pinta, o sale como «Sin dato», pero nunca como un cero.
 */

export interface PuntoDia {
  /** Minutos desde medianoche. */
  minuto: number
  valor: number | null
}

export type FaseSueno = 'despierto' | 'rem' | 'ligero' | 'profundo'

export interface Sueno {
  /** 0–100. */
  puntaje?: number
  /** Minutos dormidos, sin contar los despiertos. */
  minutos: number
  /** Minutos que necesitaba esa noche. */
  necesidad?: number
  /** "23:10" y "6:45". */
  desde?: string
  hasta?: string
  fases: Record<FaseSueno, number>
  /** Tramos seguidos de la noche, en orden. Sin ellos se pinta solo el reparto. */
  tramos?: { fase: FaseSueno; minutos: number }[]
}

export interface Signo {
  id: 'vfc' | 'reposo' | 'respiracion' | 'oxigeno' | 'temperatura'
  valor?: number
  /** Lo normal en él, no en la población. */
  normal?: { min: number; max: number }
}

export interface Entreno {
  id: string
  fecha: string
  hora?: string
  titulo: string
  tipo: SessionType
  minutos: number
  km?: number
  /** Segundos por kilómetro. */
  ritmo?: number
  fcMedia?: number
  fcMax?: number
  calorias?: number
  desnivel?: number
  /** Efecto aeróbico y anaeróbico, 0–5. */
  aerobico?: number
  anaerobico?: number
  /** Minutos en cada zona de pulso, de la 1 a la 5. */
  zonas?: [number, number, number, number, number]
  /** Segundos por kilómetro de cada parcial. */
  parciales?: number[]
}

export interface DiaValor {
  fecha: string
  valor: number | null
}

export interface DatosSalud {
  fecha: string
  /** "8:52": cuándo llegó lo último del reloj. */
  actualizado?: string
  preparacion?: number
  /** Batería corporal ahora, 0–100. */
  energia?: number
  sueno?: Sueno
  signos: Signo[]
  curvaEnergia?: PuntoDia[]
  curvaEstres?: PuntoDia[]
  pasos?: { valor: number; meta?: number }
  calorias?: { activas: number; total?: number }
  pisos?: { valor: number; meta?: number }
  /** Minutos de intensidad de la semana. */
  intensidad?: { valor: number; meta?: number }
  entrenos: Entreno[]
  /** Carga de cada día de la semana, de lunes a domingo. */
  cargaSemana?: { dias: DiaValor[]; optimo?: { min: number; max: number } }
  vo2max?: number
  /** Segundos previstos por distancia. */
  predicciones?: { distancia: string; segundos: number }[]
  historia: {
    sueno: DiaValor[]
    vfc: DiaValor[]
    reposo: DiaValor[]
    preparacion: DiaValor[]
    vo2max: DiaValor[]
  }
}
