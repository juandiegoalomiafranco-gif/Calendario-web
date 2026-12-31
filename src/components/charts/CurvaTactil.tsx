import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useAncho } from '../../hooks/useAncho'
import { caminoSuave } from '../../lib/curva'

export interface PuntoCurva {
  label: string
  /** `null` = sin dato ese día o a esa hora: la línea se corta en vez de inventarlo. */
  value: number | null
}

interface CurvaTactilProps {
  puntos: PuntoCurva[]
  /** Color CSS de la línea, p. ej. `rgb(var(--cat-blue))`. */
  color?: string
  unidad?: string
  decimales?: number
  alto?: number
  /** Escala fija (p. ej. 0–100). Sin ella se ajusta a los datos. */
  escala?: [number, number]
  /** Franja de «lo normal en ti». */
  banda?: { min: number; max: number; nombre: string }
  formato?: (v: number) => string
  /** Sigue la línea por encima de los días sin dato: para lo que no se mide a diario, como el peso. */
  unir?: boolean
  /** Qué muestra la gráfica, para el lector de pantalla. */
  titulo: string
}

const ARRIBA = 14
const ABAJO = 24
const LADO = 8

/**
 * Línea con área suave que se lee arrastrando el dedo: arriba sale el valor del punto que
 * se toca y, al soltar, vuelve al último. Así no hace falta un número sobre cada punto,
 * que en el celular se amontonaban.
 */
export function CurvaTactil({
  puntos,
  color = 'rgb(var(--accent))',
  unidad,
  decimales = 0,
  alto = 148,
  escala,
  banda,
  formato,
  unir,
  titulo,
}: CurvaTactilProps) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const svg = useRef<SVGSVGElement>(null)
  const [tocado, setTocado] = useState<number | null>(null)
  const idArea = useId()

  const conDato = puntos.flatMap((p, i) => (p.value == null ? [] : [{ i, v: p.value, label: p.label }]))
  if (conDato.length < 2) return null

  const valores = conDato.map((p) => p.v)
  if (banda && !escala) valores.push(banda.min, banda.max)
  let [min, max] = escala ?? [Math.min(...valores), Math.max(...valores)]
  if (!escala) {
    const aire = (max - min || Math.abs(max) || 1) * 0.12
    min -= aire
    max += aire
  }

  const base = alto - ABAJO
  const x = (i: number) => LADO + (i / (puntos.length - 1)) * (ancho - LADO * 2)
  const y = (v: number) => base - ((v - min) / (max - min)) * (base - ARRIBA)

  // Un tramo por cada racha de puntos seguidos con dato.
  const tramos: (typeof conDato)[] = []
  for (const p of conDato) {
    const ultimo = tramos[tramos.length - 1]
    if (ultimo && (unir || ultimo[ultimo.length - 1].i === p.i - 1)) ultimo.push(p)
    else tramos.push([p])
  }
  const linea = (t: typeof conDato) => caminoSuave(t.map((p) => ({ x: x(p.i), y: y(p.v) })))

  const activo = conDato.find((p) => p.i === tocado) ?? conDato[conDato.length - 1]
  const texto = (v: number) =>
    formato
      ? formato(v)
      : v.toLocaleString('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })

  function elegir(e: PointerEvent) {
    const r = svg.current?.getBoundingClientRect()
    if (!r) return
    const i = ((e.clientX - r.left - LADO) / (r.width - LADO * 2)) * (puntos.length - 1)
    setTocado(conDato.reduce((a, b) => (Math.abs(b.i - i) < Math.abs(a.i - i) ? b : a)).i)
  }

  function teclas(e: KeyboardEvent) {
    const paso = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!paso) return
    e.preventDefault()
    const k = conDato.indexOf(activo) + paso
    if (conDato[k]) setTocado(conDato[k].i)
  }

  // Fechas del eje: las que quepan sin tocarse, siempre con la primera y la última.
  // Con pocos puntos se elige un número de marcas que reparta parejo: si no, saltaba un mes
  // entre unas y dos entre otras.
  const saltos = puntos.length - 1
  let n = Math.min(puntos.length, Math.max(2, Math.floor(ancho / 84)))
  if (saltos <= 12) while (n > 2 && saltos % (n - 1) !== 0) n--
  const marcas = [...new Set(Array.from({ length: n }, (_, k) => Math.round((k * (puntos.length - 1)) / (n - 1))))]

  return (
    <div>
      <p className="flex items-baseline gap-1.5" aria-live="polite">
        <span className="text-xl font-semibold tabular text-content">{texto(activo.v)}</span>
        {unidad && <span className="text-caption text-content-muted">{unidad}</span>}
        <span className="ml-auto text-caption tabular text-content-muted">{activo.label}</span>
      </p>
      <div ref={ref} className="mt-1">
        <svg
          ref={svg}
          width={ancho}
          height={alto}
          tabIndex={0}
          role="img"
          aria-label={`${titulo}. De ${texto(conDato[0].v)} (${conDato[0].label}) a ${texto(conDato[conDato.length - 1].v)} (${conDato[conDato.length - 1].label}).`}
          // `pan-y`: el dedo en horizontal lee la curva; en vertical sigue bajando la página.
          className="block touch-pan-y select-none"
          onPointerDown={elegir}
          onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons > 0) && elegir(e)}
          onPointerUp={(e) => e.pointerType !== 'mouse' && setTocado(null)}
          onPointerCancel={() => setTocado(null)}
          onPointerLeave={() => setTocado(null)}
          onKeyDown={teclas}
          onBlur={() => setTocado(null)}
        >
          <defs>
            <linearGradient id={idArea} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.22} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {banda && (
            <rect
              x={0}
              width={ancho}
              y={y(banda.max)}
              height={Math.max(2, y(banda.min) - y(banda.max))}
              rx={6}
              fill="rgb(var(--surface-2))"
            />
          )}
          <line x1={0} x2={ancho} y1={base} y2={base} stroke="rgb(var(--line))" />
          {tramos.map((t) => (
            <g key={t[0].i}>
              {t.length > 1 && (
                <path d={`${linea(t)}L${x(t[t.length - 1].i)},${base}L${x(t[0].i)},${base}Z`} fill={`url(#${idArea})`} />
              )}
              <path d={linea(t)} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {tocado != null && (
            <line x1={x(activo.i)} x2={x(activo.i)} y1={ARRIBA - 8} y2={base} stroke="rgb(var(--line-strong))" />
          )}
          <circle cx={x(activo.i)} cy={y(activo.v)} r={5} fill={color} stroke="rgb(var(--surface))" strokeWidth={2} />
          {marcas.map((i) => (
            <text
              key={i}
              x={i === 0 ? 0 : i === puntos.length - 1 ? ancho : x(i)}
              y={alto - 5}
              textAnchor={i === 0 ? 'start' : i === puntos.length - 1 ? 'end' : 'middle'}
              fontSize={12}
              fill="rgb(var(--text-muted))"
            >
              {puntos[i].label}
            </text>
          ))}
        </svg>
      </div>
      {banda && (
        <p className="mt-1 flex items-center gap-1.5 text-caption text-content-muted">
          <span className="h-2.5 w-4 rounded-sm bg-surface-3" aria-hidden />
          {banda.nombre}: {texto(banda.min)}–{texto(banda.max)}
          {unidad ? ` ${unidad}` : ''}
        </p>
      )}
    </div>
  )
}
