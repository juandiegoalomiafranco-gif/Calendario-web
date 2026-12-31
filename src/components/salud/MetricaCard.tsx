import type { ReactNode } from 'react'
import { useAncho } from '../../hooks/useAncho'
import { caminoSuave } from '../../lib/curva'
import { Card } from '../ui/Card'
import { cx } from '../../lib/cx'

const ALTO = 44

/** La última semana en una línea sin ejes: dice hacia dónde va, no cuánto; el cuánto va arriba. */
export function MiniLinea({ valores, color }: { valores: (number | null)[]; color: string }) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const con = valores.flatMap((v, i) => (v == null ? [] : [{ i, v }]))
  if (con.length < 2) return null
  const [min, max] = [Math.min(...con.map((p) => p.v)), Math.max(...con.map((p) => p.v))]
  const puntos = con.map((p) => ({
    x: 5 + (p.i / (valores.length - 1)) * (ancho - 10),
    y: max === min ? ALTO / 2 : ALTO - 7 - ((p.v - min) / (max - min)) * (ALTO - 14),
  }))
  const fin = puntos[puntos.length - 1]
  return (
    <div ref={ref} aria-hidden>
      <svg width={ancho} height={ALTO} className="block">
        <path d={caminoSuave(puntos)} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
        <circle cx={fin.x} cy={fin.y} r={4.5} fill={color} stroke="rgb(var(--surface))" strokeWidth={2} />
      </svg>
    </div>
  )
}

/** Una cosa por tarjeta: el nombre, un número grande y, debajo, su última semana. */
export function MetricaCard({
  nombre,
  valor,
  unidad,
  pie,
  aviso,
  children,
}: {
  nombre: string
  valor?: string
  unidad?: string
  pie?: string
  /** El pie dice que algo se salió de lo normal. */
  aviso?: boolean
  children?: ReactNode
}) {
  return (
    <Card className="flex min-w-0 flex-col">
      <p className="text-caption text-content-muted">{nombre}</p>
      {valor && (
        <p className="mt-1 whitespace-nowrap text-title tabular text-content">
          {valor}
          {unidad && <span className="ml-1 text-caption font-normal tracking-normal text-content-muted">{unidad}</span>}
        </p>
      )}
      <div className="mt-auto pt-3">{children}</div>
      {pie && <p className={cx('mt-2 text-caption', aviso ? 'font-semibold text-warn' : 'text-content-muted')}>{pie}</p>}
    </Card>
  )
}
