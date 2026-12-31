import type { ReactNode } from 'react'

interface AnilloProps {
  /** 0–1. */
  lleno: number
  /** Color CSS. */
  color: string
  lado: number
  grosor: number
  children?: ReactNode
}

/** Aro de progreso con algo dentro (un icono o una cifra). Decorativo: el dato va escrito al lado. */
export function Anillo({ lleno, color, lado, grosor, children }: AnilloProps) {
  const r = (lado - grosor) / 2
  const vuelta = 2 * Math.PI * r
  const parte = Math.max(0, Math.min(1, lleno))
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: lado, height: lado }}>
      <svg viewBox={`0 0 ${lado} ${lado}`} className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx={lado / 2} cy={lado / 2} r={r} fill="none" stroke="rgb(var(--surface-3))" strokeWidth={grosor} />
        {parte > 0 && (
          <circle
            cx={lado / 2}
            cy={lado / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={grosor}
            strokeLinecap="round"
            strokeDasharray={`${parte * vuelta} ${vuelta}`}
          />
        )}
      </svg>
      <span className="relative">{children}</span>
    </span>
  )
}
