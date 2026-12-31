import type { Factor } from './tipos'

const R = 74
const CX = 160
const CY = 112

/** Un vértice por factor, el primero arriba. `k` va de 0 (centro) a 1 (borde). */
const vertice = (i: number, n: number, k: number) => {
  const a = (i / n) * 2 * Math.PI - Math.PI / 2
  return { x: CX + Math.cos(a) * R * k, y: CY + Math.sin(a) * R * k }
}
const poligono = (puntos: { x: number; y: number }[]) =>
  puntos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

/**
 * Qué empuja el puntaje de hoy y qué lo frena. Cada punta lleva su nombre y su número: la
 * forma dice «por dónde flaquea» de un vistazo, pero el área sola no se puede leer.
 */
export function Radar({ factores }: { factores: Factor[] }) {
  const n = factores.length
  return (
    <svg
      viewBox="0 0 320 228"
      className="mx-auto block w-full max-w-[380px]"
      role="img"
      aria-label={`Factores del puntaje: ${factores.map((f) => `${f.nombre} ${f.valor}`).join(', ')}.`}
    >
      {[1 / 3, 2 / 3, 1].map((k) => (
        <polygon
          key={k}
          points={poligono(factores.map((_, i) => vertice(i, n, k)))}
          fill="none"
          stroke="rgb(var(--line-strong))"
        />
      ))}
      {factores.map((f, i) => {
        const p = vertice(i, n, 1)
        return <line key={f.nombre} x1={CX} y1={CY} x2={p.x} y2={p.y} stroke="rgb(var(--line))" />
      })}
      <polygon
        points={poligono(factores.map((f, i) => vertice(i, n, f.valor / 100)))}
        fill="rgb(var(--brand) / 0.35)"
        stroke="rgb(var(--brand-trazo))"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {factores.map((f, i) => {
        const punto = vertice(i, n, f.valor / 100)
        const { x, y } = vertice(i, n, 1.17)
        const lado = Math.abs(x - CX) < 6 ? 'middle' : x > CX ? 'start' : 'end'
        const arriba = y < CY - R
        return (
          <g key={f.nombre}>
            <circle cx={punto.x} cy={punto.y} r={3.5} fill="rgb(var(--brand-trazo))" stroke="rgb(var(--hero-to))" strokeWidth={1.5} />
            <text x={x} y={arriba ? y - 9 : y} textAnchor={lado} fontSize={12} fill="rgb(var(--text-muted))">
              {f.nombre}
              <tspan x={x} dy={15} fontSize={13} fontWeight={600} fill="rgb(var(--text))">
                {f.valor}
              </tspan>
            </text>
          </g>
        )
      })}
    </svg>
  )
}
