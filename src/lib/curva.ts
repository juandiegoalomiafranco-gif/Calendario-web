export interface Punto {
  x: number
  y: number
}

/**
 * Camino SVG suave que pasa por todos los puntos (cúbica monótona).
 *
 * No vale cualquier curva: una de Bézier corriente se pasa de largo en los picos y dibuja
 * un máximo que nunca existió. Esta no sube ni baja más que los datos.
 */
export function caminoSuave(p: Punto[]): string {
  if (p.length === 0) return ''
  const n = p.length
  const f = (v: number) => v.toFixed(1)
  let d = `M${f(p[0].x)},${f(p[0].y)}`
  if (n === 1) return d
  const pend = p.slice(1).map((b, i) => (b.y - p[i].y) / (b.x - p[i].x || 1))
  const m = p.map((_, i) => {
    if (i === 0) return pend[0]
    if (i === n - 1) return pend[n - 2]
    const [a, b] = [pend[i - 1], pend[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1].x - p[i].x) / 3
    d += `C${f(p[i].x + h)},${f(p[i].y + m[i] * h)} ${f(p[i + 1].x - h)},${f(p[i + 1].y - m[i + 1] * h)} ${f(p[i + 1].x)},${f(p[i + 1].y)}`
  }
  return d
}
