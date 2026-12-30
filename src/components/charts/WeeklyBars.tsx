import { cx } from '../../lib/cx'

interface Bar {
  label: string
  value: number
  display?: string
}

interface WeeklyBarsProps {
  bars: Bar[]
  /** Máximo fijo para la escala (p. ej. 100 para porcentajes). Por defecto, el mayor valor. */
  max?: number
  /** Barra destacada; por defecto la última, que es la semana o el mes en curso. */
  destacada?: number
  /** Clase de color de las barras, p. ej. `bg-cat-violet`. */
  colorClass?: string
  /** Franja objetivo, en las mismas unidades que los valores. */
  objetivo?: { min: number; max: number; nombre: string }
  /** Qué decir cuando todo está en cero, en vez de dejar un marco en blanco. */
  vacio?: string
}

/**
 * Barras por semana, mes o día. Va dentro de una tarjeta: no pinta la suya (antes sí, y
 * quedaba una tarjeta dentro de otra que en el celular se comía un tercio del ancho).
 */
export function WeeklyBars({
  bars,
  max,
  destacada = bars.length - 1,
  colorClass = 'bg-primary',
  objetivo,
  vacio = 'Aún no hay datos.',
}: WeeklyBarsProps) {
  if (!bars.some((b) => b.value > 0)) {
    return <p className="py-4 text-caption text-content-muted">{vacio}</p>
  }
  const escala = max ?? Math.max(...bars.map((b) => b.value), objetivo?.max ?? 0, 1)
  return (
    <div>
      <ul className="flex gap-1.5">
        {bars.map((b, i) => (
          <li key={`${b.label}-${i}`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            {/* El aire de arriba es para la cifra de la barra más alta. */}
            <div className="relative flex h-32 w-full items-end justify-center border-b border-line pt-6">
              <div className="relative flex h-full w-full items-end justify-center">
                {objetivo && (
                  <span
                    aria-hidden
                    // Se alarga hasta la mitad del hueco para que las siete se lean como una franja.
                    className="absolute -inset-x-[3px] bg-surface-2"
                    style={{
                      bottom: `${(objetivo.min / escala) * 100}%`,
                      height: `${((objetivo.max - objetivo.min) / escala) * 100}%`,
                    }}
                  />
                )}
                <div
                  className={cx(
                    'relative w-full max-w-[24px] rounded-t transition-[height] duration-300 ease-out',
                    colorClass,
                    i !== destacada && 'opacity-35',
                  )}
                  style={{ height: b.value > 0 ? `max(3px, ${(b.value / escala) * 100}%)` : 0 }}
                >
                  {b.value > 0 && (
                    <span className="sr-only">{b.display ?? b.value}</span>
                  )}
                </div>
                {b.value > 0 && (
                  <span
                    aria-hidden
                    className={cx(
                      'absolute whitespace-nowrap pb-1 text-[11px] font-semibold tabular',
                      i === destacada ? 'text-content' : 'text-content-muted',
                    )}
                    style={{ bottom: `${(b.value / escala) * 100}%` }}
                  >
                    {b.display ?? b.value}
                  </span>
                )}
              </div>
            </div>
            <span
              className={cx(
                'whitespace-nowrap text-[11px]',
                i === destacada ? 'font-semibold text-content' : 'text-content-muted',
              )}
            >
              {b.label}
            </span>
          </li>
        ))}
      </ul>
      {objetivo && (
        <p className="mt-3 flex items-center gap-1.5 text-caption text-content-muted">
          <span className="h-2.5 w-4 rounded-sm bg-surface-3" aria-hidden />
          {objetivo.nombre}
        </p>
      )}
    </div>
  )
}
