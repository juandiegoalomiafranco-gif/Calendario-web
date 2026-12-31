import { nivelEstres } from './formato'

const W = 132
const G = 11
const R = (W - G) / 2
const CX = W / 2

const punto = (k: number) => {
  const a = Math.PI * (1 - k)
  return { x: CX + Math.cos(a) * R, y: CX - Math.sin(a) * R }
}
const arco = (a: number, b: number) => {
  const [p, q] = [punto(a), punto(b)]
  return `M${p.x.toFixed(1)},${p.y.toFixed(1)}A${R},${R} 0 0 1 ${q.x.toFixed(1)},${q.y.toFixed(1)}`
}

/** Medio círculo en cuatro tramos (reposo, bajo, medio, alto) y un punto donde está él. */
export function MedidorEstres({ valor }: { valor: number }) {
  const aqui = punto(Math.max(0.02, Math.min(0.98, valor / 100)))
  return (
    <div className="relative mx-auto w-full max-w-[132px]">
      <svg viewBox={`0 0 ${W} ${CX + G / 2 + 1}`} className="block w-full" aria-hidden>
        {[0.3, 0.5, 0.75, 1].map((o, i) => (
          <path
            key={o}
            d={arco(i * 0.25 + (i ? 0.012 : 0), (i + 1) * 0.25 - (i < 3 ? 0.012 : 0))}
            fill="none"
            stroke="rgb(var(--cat-orange))"
            strokeOpacity={o}
            strokeWidth={G}
          />
        ))}
        <circle cx={aqui.x} cy={aqui.y} r={7} fill="rgb(var(--text))" stroke="rgb(var(--surface))" strokeWidth={3} />
      </svg>
      <p className="absolute inset-x-0 bottom-0 text-center text-title leading-none tabular text-content">{valor}</p>
      <p className="sr-only">{nivelEstres(valor)}</p>
    </div>
  )
}
