import { CurvaTactil } from './CurvaTactil'

interface TrendLineProps {
  points: { label: string; value: number }[]
  unit?: string
  color?: string
  /** Decimales al mostrar cada valor. */
  decimals?: number
  /** Qué se está viendo, para el lector de pantalla. */
  title?: string
}

/** Tendencia sencilla. Va dentro de una tarjeta: no pinta la suya. */
export function TrendLine({ points, unit, color, decimals = 1, title = 'Tendencia' }: TrendLineProps) {
  return <CurvaTactil puntos={points} unidad={unit} color={color} decimales={decimals} titulo={title} />
}
