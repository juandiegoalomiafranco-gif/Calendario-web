import { cx } from '../../lib/cx'

interface DialProps {
  nombre: string
  /** 0–100. Sin valor se pinta el aro vacío y un guion. */
  valor?: number
  nivel?: string
  /** Color CSS del aro. */
  color: string
  grande?: boolean
}

/** Dial de 0 a 100: el número manda, el aro lo refuerza y debajo va qué significa. */
export function Dial({ nombre, valor, nivel, color, grande }: DialProps) {
  const lado = grande ? 124 : 88
  const grosor = grande ? 10 : 8
  const r = (lado - grosor) / 2
  const vuelta = 2 * Math.PI * r
  const lleno = valor == null ? 0 : Math.max(0, Math.min(100, valor)) / 100

  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      {/* En celulares de menos de 390 px los tres aros se tocaban: se encogen un poco. */}
      <div
        className={cx(
          'relative grid aspect-square place-items-center',
          grande ? 'w-[108px] min-[390px]:w-[124px]' : 'w-[76px] min-[390px]:w-[88px]',
        )}
      >
        <svg viewBox={`0 0 ${lado} ${lado}`} className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx={lado / 2} cy={lado / 2} r={r} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={grosor} />
          {lleno > 0 && (
            <circle
              cx={lado / 2}
              cy={lado / 2}
              r={r}
              fill="none"
              stroke={color}
              strokeWidth={grosor}
              strokeLinecap="round"
              strokeDasharray={`${lleno * vuelta} ${vuelta}`}
            />
          )}
        </svg>
        <span
          className={
            grande
              ? 'text-[42px] font-semibold leading-none tracking-tight tabular'
              : 'text-[26px] font-semibold leading-none tracking-tight tabular'
          }
        >
          {valor ?? '–'}
        </span>
      </div>
      <p className="mt-2 text-caption font-semibold">{nombre}</p>
      <p className="text-caption text-hero-fg/65">{valor == null ? 'Sin dato' : nivel}</p>
    </div>
  )
}
