import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
} from 'd3-force'
import { AREAS, COLOR_AREA, SIN_AREA } from '../../lib/memoria'
import type { Grafo, NodoGrafo } from '../../lib/memoriaGrafo'

/** Lo que tapa el lienzo por cada lado (buscador, panel): «centrar» cuenta con ello. */
export interface Margen {
  arriba: number
  derecha: number
  abajo: number
  izquierda: number
}

export interface LienzoRef {
  acercar: () => void
  alejar: () => void
  /** Encuadra todo el grafo. */
  encuadrar: () => void
  centrar: (id: string) => void
}

interface Props {
  grafo: Grafo
  seleccionado: string | null
  /** Si no es `null`, lo demás se apaga (resultados de la búsqueda). */
  resaltados: ReadonlySet<string> | null
  margen: Margen
  /** Cambia con el tema, para volver a leer los colores de `tokens.css`. */
  tema: string
  onSeleccionar: (id: string | null) => void
}

/** Un nodo dentro de la simulación. */
interface Punto {
  id: string
  n: NodoGrafo
  r: number
  x: number
  y: number
  vx?: number
  vy?: number
  fx?: number | null
  fy?: number | null
  /** De qué lado va su título; se recuerda para que no salte de sitio al moverse. */
  lado?: number
}

interface Linea {
  source: Punto
  target: Punto
  etiqueta: boolean
}

/** Izquierda, arriba, derecha, abajo. */
type Caja = [number, number, number, number]

interface Vista {
  x: number
  y: number
  k: number
}

const K_MIN = 0.12
const K_MAX = 5
const DURACION = 420

const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const radio = (n: NodoGrafo) =>
  n.clase === 'nota' ? 6 + Math.sqrt(n.grado) * 2.4 : n.clase === 'etiqueta' ? 4.5 + Math.sqrt(n.grado) : 4.5
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * El grafo, dibujado en un canvas: con cientos de notas, un elemento del DOM por nodo se
 * arrastraba en el celular. Las fuerzas las calcula d3-force; el dibujo, los gestos y la
 * cámara son de aquí.
 *
 * Solo se pinta cuando algo cambia (la simulación, un gesto, la cámara): con el grafo
 * quieto no gasta batería.
 */
export const LienzoGrafo = forwardRef<LienzoRef, Props>(function LienzoGrafo(props, ref) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const motor = useRef<Motor | null>(null)

  useEffect(() => {
    const m = new Motor(lienzo.current as HTMLCanvasElement)
    motor.current = m
    return () => {
      m.destruir()
      motor.current = null
    }
  }, [])

  const { grafo, seleccionado, resaltados, margen, tema, onSeleccionar } = props
  // El orden importa: el margen y la selección tienen que estar antes de encuadrar.
  useEffect(() => motor.current?.ponerOpciones({ seleccionado, resaltados, margen, onSeleccionar }))
  useEffect(() => motor.current?.leerColores(), [tema])
  useEffect(() => motor.current?.ponerGrafo(grafo), [grafo])

  useImperativeHandle(ref, () => ({
    acercar: () => motor.current?.zoom(1.5),
    alejar: () => motor.current?.zoom(1 / 1.5),
    encuadrar: () => motor.current?.encuadrar(),
    centrar: (id) => motor.current?.centrar(id),
  }))

  return (
    <canvas
      ref={lienzo}
      tabIndex={0}
      role="application"
      aria-label="Mapa de la memoria. Arrastra para moverte, usa más y menos para acercar. También puedes abrir cualquier nota desde el buscador."
      // `touch-none`: los gestos son del mapa, no del scroll de la página.
      className="absolute inset-0 h-full w-full cursor-grab touch-none select-none outline-none"
    />
  )
})

class Motor {
  private ctx: CanvasRenderingContext2D
  private ancho = 0
  private alto = 0
  private vista: Vista = { x: 0, y: 0, k: 1 }
  private viaje: { desde: Vista; hasta: Vista; t0: number } | null = null
  private puntos = new Map<string, Punto>()
  private lineas: Linea[] = []
  private vecinos: Grafo['vecinos'] = new Map()
  private sim: Simulation<Punto, undefined>
  private cuadro = 0
  private encima: string | null = null
  /** Mientras nadie haya movido la cámara, se sigue al grafo para que quepa entero. */
  private seguir = true
  /** Nodo que la cámara mantiene centrado mientras el mapa se asienta. */
  private ancla: string | null = null
  private colores: Record<string, string> = {}
  private opciones: Pick<Props, 'seleccionado' | 'resaltados' | 'margen' | 'onSeleccionar'> = {
    seleccionado: null,
    resaltados: null,
    margen: { arriba: 0, derecha: 0, abajo: 0, izquierda: 0 },
    onSeleccionar: () => undefined,
  }
  private limpieza = new AbortController()
  private observador: ResizeObserver
  /** Cuánto se ve apagado lo que no toca: va y viene con suavidad. */
  private apagado = 0

  constructor(private c: HTMLCanvasElement) {
    this.ctx = c.getContext('2d') as CanvasRenderingContext2D
    this.leerColores()
    this.sim = forceSimulation<Punto>([])
      .velocityDecay(0.35)
      .on('tick', () => this.pedir())
      .stop()
    this.observador = new ResizeObserver(() => this.medir())
    this.observador.observe(c)
    this.medir()
    this.gestos()
    // La letra llega después que el primer dibujo.
    void document.fonts?.ready.then(() => this.pedir())
  }

  destruir() {
    this.sim.stop()
    this.observador.disconnect()
    this.limpieza.abort()
    cancelAnimationFrame(this.cuadro)
  }

  // --- Datos -----------------------------------------------------------------

  ponerOpciones(o: typeof this.opciones) {
    this.opciones = o
    this.pedir()
  }

  leerColores() {
    const css = getComputedStyle(document.documentElement)
    const leer = (v: string) => css.getPropertyValue(v).trim()
    this.colores = {
      fondo: leer('--bg'),
      linea: leer('--text-subtle'),
      texto: leer('--text'),
      suave: leer('--text-muted'),
      marca: leer('--brand'),
    }
    for (const [area, v] of Object.entries(COLOR_AREA)) this.colores[area] = leer(v)
    this.pedir()
  }

  private rgb(nombre: string, alfa = 1) {
    return `rgb(${this.colores[nombre] ?? this.colores[SIN_AREA]} / ${alfa})`
  }

  ponerGrafo(g: Grafo) {
    const antes = this.puntos
    const primera = antes.size === 0
    const abierto = 110 + Math.sqrt(g.nodos.length) * 30

    // Cada área tira de sus notas hacia su propio rincón: los colores forman barrios.
    const areas = [...AREAS, SIN_AREA].filter((a) =>
      g.nodos.some((n) => n.clase === 'nota' && n.area === a),
    )
    // Con la forma de la pantalla: a lo alto en el celular, a lo ancho en el computador.
    const f = this.foco()
    const forma = limitar(Math.sqrt(f.w / f.h), 0.78, 1.3)
    const centro = (area: string) => {
      if (areas.length < 2) return { x: 0, y: 0 }
      const a = (areas.indexOf(area) / areas.length) * Math.PI * 2 - Math.PI * 0.75
      return { x: Math.cos(a) * abierto * forma, y: (Math.sin(a) * abierto) / forma }
    }

    this.puntos = new Map(
      g.nodos.map((n, i) => {
        const viejo = antes.get(n.id)
        if (viejo) return [n.id, Object.assign(viejo, { n, r: radio(n) })]
        // Nace junto a algo conocido, o en su barrio, en espiral: siempre igual.
        const vecino = [...(g.vecinos.get(n.id) ?? [])].map((v) => antes.get(v)).find(Boolean)
        const c = vecino ?? (n.clase === 'nota' ? centro(n.area) : { x: 0, y: 0 })
        const giro = i * 2.4
        const lejos = vecino ? 24 : 8 * Math.sqrt(i + 1)
        return [n.id, { id: n.id, n, r: radio(n), x: c.x + Math.cos(giro) * lejos, y: c.y + Math.sin(giro) * lejos }]
      }),
    )
    this.vecinos = g.vecinos
    const punto = (id: string) => this.puntos.get(id) as Punto
    this.lineas = g.aristas.map((a) => ({
      source: punto(a.origen),
      target: punto(a.destino),
      etiqueta: a.clase === 'etiqueta',
    }))
    if (this.encima && !this.puntos.has(this.encima)) this.encima = null

    const tira = (p: Punto) => (p.n.clase === 'nota' ? 0.07 : 0.015)
    this.sim
      .nodes([...this.puntos.values()])
      .force('lineas', forceLink<Punto, Linea>(this.lineas).distance((l) => (l.etiqueta ? 62 : 48)).strength((l) => (l.etiqueta ? 0.12 : 0.35)))
      .force('carga', forceManyBody<Punto>().strength((p) => -70 - p.r * 9).distanceMax(420))
      .force('choque', forceCollide<Punto>((p) => p.r + 7).strength(0.8))
      .force('x', forceX<Punto>((p) => (p.n.clase === 'nota' ? centro(p.n.area).x : 0)).strength(tira))
      .force('y', forceY<Punto>((p) => (p.n.clase === 'nota' ? centro(p.n.area).y : 0)).strength(tira))

    this.seguir = true
    this.ancla = null
    // Se adelanta lo más brusco sin pintarlo; el resto se ve asentarse.
    this.sim.alpha(primera ? 1 : 0.6).stop()
    const adelanto = quieto() ? 300 : primera ? 60 : 0
    this.sim.tick(adelanto)
    if (adelanto) this.vista = this.vistaEntera()
    if (!quieto()) this.sim.restart()
    this.pedir()
  }

  // --- Cámara ----------------------------------------------------------------

  private medir() {
    const { width, height } = this.c.getBoundingClientRect()
    if (!width || !height) return
    const escala = Math.min(window.devicePixelRatio || 1, 3)
    this.ancho = width
    this.alto = height
    this.c.width = Math.round(width * escala)
    this.c.height = Math.round(height * escala)
    this.ctx.setTransform(escala, 0, 0, escala, 0, 0)
    if (this.seguir) this.vista = this.vistaEntera()
    this.dibujar() // en el acto: cambiar el tamaño borra el canvas y parpadearía
  }

  /** El centro de lo que de verdad se ve, descontando buscador y panel. */
  private foco() {
    const m = this.opciones.margen
    return {
      x: (m.izquierda + this.ancho - m.derecha) / 2,
      y: (m.arriba + this.alto - m.abajo) / 2,
      w: Math.max(80, this.ancho - m.izquierda - m.derecha),
      h: Math.max(80, this.alto - m.arriba - m.abajo),
    }
  }

  private vistaEntera(): Vista {
    const f = this.foco()
    if (this.puntos.size === 0) return { x: f.x, y: f.y, k: 1 }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const p of this.puntos.values()) {
      x0 = Math.min(x0, p.x - p.r)
      x1 = Math.max(x1, p.x + p.r)
      y0 = Math.min(y0, p.y - p.r)
      y1 = Math.max(y1, p.y + p.r)
    }
    // Sitio para los títulos; menos si la ventana que queda es pequeña (celular con nota).
    const aire = Math.min(72, f.h * 0.28)
    const k = limitar(Math.min((f.w - aire) / (x1 - x0 || 1), (f.h - aire) / (y1 - y0 || 1)), K_MIN, 1.6)
    return { k, x: f.x - ((x0 + x1) / 2) * k, y: f.y - ((y0 + y1) / 2) * k }
  }

  private soltarCamara() {
    this.seguir = false
    this.ancla = null
  }

  private vistaDe(p: Punto, k: number): Vista {
    const f = this.foco()
    return { k, x: f.x - p.x * k, y: f.y - p.y * k }
  }

  private viajar(hasta: Vista) {
    if (quieto()) this.vista = hasta
    else this.viaje = { desde: this.vista, hasta, t0: performance.now() }
    this.pedir()
  }

  encuadrar() {
    this.viajar(this.vistaEntera())
    this.soltarCamara()
  }

  centrar(id: string) {
    const p = this.puntos.get(id)
    if (!p) return
    this.soltarCamara()
    this.ancla = id
    this.viajar(this.vistaDe(p, limitar(this.vista.k, 1.1, 2.4)))
  }

  zoom(factor: number) {
    const f = this.foco()
    const base = this.viaje?.hasta ?? this.vista
    this.soltarCamara()
    this.viajar(this.acercada(base, factor, f.x, f.y))
  }

  /** Acercar dejando quieto lo que hay bajo (cx, cy). */
  private acercada(v: Vista, factor: number, cx: number, cy: number): Vista {
    const k = limitar(v.k * factor, K_MIN, K_MAX)
    const f = k / v.k
    return { k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f }
  }

  // --- Gestos ----------------------------------------------------------------

  private en(px: number, py: number, holgura: number): Punto | null {
    const x = (px - this.vista.x) / this.vista.k
    const y = (py - this.vista.y) / this.vista.k
    let mejor: Punto | null = null
    let cerca = Infinity
    for (const p of this.puntos.values()) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r
      if (d < holgura / this.vista.k && d < cerca) {
        cerca = d
        mejor = p
      }
    }
    return mejor
  }

  private gestos() {
    const { c } = this
    const signal = this.limpieza.signal
    const dedos = new Map<number, { x: number; y: number }>()
    let inicio: { x: number; y: number } | null = null
    let agarrado: Punto | null = null
    let movido = false

    const sitio = (e: PointerEvent | WheelEvent) => {
      const r = c.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const pellizco = () => {
      const [a, b] = [...dedos.values()]
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    const soltar = () => {
      if (!agarrado) return
      agarrado.fx = null
      agarrado.fy = null
      agarrado = null
      this.sim.alphaTarget(0)
    }

    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      const p = sitio(e)
      c.setPointerCapture(e.pointerId)
      dedos.set(e.pointerId, p)
      this.viaje = null
      if (dedos.size === 1) {
        inicio = p
        movido = false
        agarrado = this.en(p.x, p.y, e.pointerType === 'mouse' ? 5 : 18)
      } else {
        // Segundo dedo: es un pellizco, no un arrastre.
        movido = true
        soltar()
      }
    }, { signal })

    c.addEventListener('pointermove', (e) => {
      const p = sitio(e)
      const antes = dedos.get(e.pointerId)
      if (!antes) {
        if (e.pointerType !== 'mouse') return
        const id = this.en(p.x, p.y, 5)?.id ?? null
        if (id !== this.encima) {
          this.encima = id
          c.style.cursor = id ? 'pointer' : ''
          this.pedir()
        }
        return
      }
      if (dedos.size >= 2) {
        const a = pellizco()
        dedos.set(e.pointerId, p)
        const b = pellizco()
        const v = this.acercada(this.vista, b.d / a.d, a.x, a.y)
        this.vista = { ...v, x: v.x + b.x - a.x, y: v.y + b.y - a.y }
        this.soltarCamara()
        this.pedir()
        return
      }
      dedos.set(e.pointerId, p)
      if (!movido && inicio && Math.hypot(p.x - inicio.x, p.y - inicio.y) < 6) return
      if (!movido) {
        movido = true
        this.soltarCamara()
        c.style.cursor = 'grabbing'
        if (agarrado && !quieto()) this.sim.alphaTarget(0.25).restart()
      }
      if (agarrado) {
        const x = (p.x - this.vista.x) / this.vista.k
        const y = (p.y - this.vista.y) / this.vista.k
        agarrado.fx = agarrado.x = x
        agarrado.fy = agarrado.y = y
      } else {
        this.vista = { ...this.vista, x: this.vista.x + p.x - antes.x, y: this.vista.y + p.y - antes.y }
      }
      this.pedir()
    }, { signal })

    const fin = (e: PointerEvent) => {
      if (!dedos.delete(e.pointerId)) return
      if (e.type === 'pointerup' && !movido && dedos.size === 0) {
        const id = agarrado?.id ?? null
        soltar()
        this.opciones.onSeleccionar(id)
      }
      soltar()
      c.style.cursor = ''
    }
    c.addEventListener('pointerup', fin, { signal })
    c.addEventListener('pointercancel', fin, { signal })
    c.addEventListener('pointerleave', () => {
      if (!this.encima || dedos.size) return
      this.encima = null
      this.pedir()
    }, { signal })

    // `passive: false`: hay que frenar el zoom de la página del pellizco en el trackpad.
    c.addEventListener('wheel', (e) => {
      e.preventDefault()
      const p = sitio(e)
      const paso = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      this.viaje = null
      this.soltarCamara()
      this.vista = this.acercada(this.vista, Math.exp(-limitar(paso, -80, 80) * (e.ctrlKey ? 0.012 : 0.003)), p.x, p.y)
      this.pedir()
    }, { signal, passive: false })

    c.addEventListener('keydown', (e) => {
      const paso: Record<string, [number, number]> = {
        ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60],
      }
      if (paso[e.key]) {
        this.viaje = null
        this.soltarCamara()
        this.vista = { ...this.vista, x: this.vista.x + paso[e.key][0], y: this.vista.y + paso[e.key][1] }
        this.pedir()
      } else if (e.key === '+' || e.key === '=') this.zoom(1.3)
      else if (e.key === '-') this.zoom(1 / 1.3)
      else if (e.key === '0') this.encuadrar()
      else return
      e.preventDefault()
    }, { signal })
  }

  // --- Dibujo ----------------------------------------------------------------

  private pedir() {
    if (this.cuadro) return
    this.cuadro = requestAnimationFrame(() => {
      this.cuadro = 0
      this.dibujar()
    })
  }

  private dibujar() {
    const { ctx } = this
    if (!this.ancho) return

    const ancla = this.ancla ? this.puntos.get(this.ancla) : undefined
    if (this.viaje) {
      if (ancla) this.viaje.hasta = this.vistaDe(ancla, this.viaje.hasta.k)
      const t = limitar((performance.now() - this.viaje.t0) / DURACION, 0, 1)
      const s = 1 - (1 - t) ** 3
      const { desde, hasta } = this.viaje
      const mezcla = (a: number, b: number) => a + (b - a) * s
      this.vista = { x: mezcla(desde.x, hasta.x), y: mezcla(desde.y, hasta.y), k: mezcla(desde.k, hasta.k) }
      if (t >= 1) this.viaje = null
      else this.pedir()
    } else if (ancla && this.sim.alpha() > this.sim.alphaMin()) {
      this.vista = this.vistaDe(ancla, this.vista.k)
    } else if (this.seguir && this.sim.alpha() > this.sim.alphaMin()) {
      const v = this.vistaEntera()
      const s = 0.12
      this.vista = {
        x: this.vista.x + (v.x - this.vista.x) * s,
        y: this.vista.y + (v.y - this.vista.y) * s,
        k: this.vista.k + (v.k - this.vista.k) * s,
      }
    }

    // Lo que manda: el nodo bajo el ratón, si no el elegido, si no la búsqueda.
    const { seleccionado, resaltados } = this.opciones
    const activo = this.encima ?? (seleccionado && this.puntos.has(seleccionado) ? seleccionado : null)
    const cerca = activo ? this.vecinos.get(activo) : undefined
    const vivo = (id: string) => (activo ? id === activo || !!cerca?.has(id) : resaltados ? resaltados.has(id) : true)
    const meta = activo || resaltados ? 1 : 0
    if (Math.abs(meta - this.apagado) > 0.02 && !quieto()) {
      this.apagado += (meta - this.apagado) * 0.22
      this.pedir()
    } else this.apagado = meta
    const tenue = 1 - this.apagado * 0.84

    const { x: vx, y: vy, k } = this.vista
    const X = (p: Punto) => p.x * k + vx
    const Y = (p: Punto) => p.y * k + vy
    ctx.clearRect(0, 0, this.ancho, this.alto)

    // Líneas: primero las apagadas y encima las del nodo activo, con su color.
    ctx.lineCap = 'round'
    for (const arriba of [false, true]) {
      for (const l of this.lineas) {
        const suya = activo != null && (l.source.id === activo || l.target.id === activo)
        if (suya !== arriba) continue
        const otro = l.source.id === activo ? l.target : l.source
        const dueno = l.source.n.clase === 'nota' ? l.source : l.target
        ctx.strokeStyle = suya
          ? this.rgb(otro.n.clase === 'nota' ? otro.n.area : dueno.n.area, 0.85)
          : this.rgb('linea', (l.etiqueta ? 0.26 : 0.45) * (vivo(l.source.id) && vivo(l.target.id) ? 1 : tenue))
        ctx.lineWidth = suya ? 1.8 : limitar(k, 0.6, 1.3)
        ctx.setLineDash(l.target.n.clase === 'ausente' ? [3, 4] : [])
        ctx.beginPath()
        ctx.moveTo(X(l.source), Y(l.source))
        ctx.lineTo(X(l.target), Y(l.target))
        ctx.stroke()
      }
    }
    ctx.setLineDash([])

    // Nodos. De lejos no se encogen del todo: un punto de 1 px no se puede tocar.
    const escala = Math.max(k, 0.34)
    for (const p of this.puntos.values()) {
      const x = X(p)
      const y = Y(p)
      const r = p.r * escala
      if (x < -r - 8 || y < -r - 8 || x > this.ancho + r + 8 || y > this.alto + r + 8) continue
      ctx.globalAlpha = vivo(p.id) ? 1 : tenue
      ctx.beginPath()
      if (p.n.clase === 'etiqueta') {
        // Un rombo: se distingue de una nota aunque no se vea el color.
        ctx.moveTo(x, y - r * 1.2)
        ctx.lineTo(x + r * 1.2, y)
        ctx.lineTo(x, y + r * 1.2)
        ctx.lineTo(x - r * 1.2, y)
        ctx.closePath()
      } else ctx.arc(x, y, r, 0, Math.PI * 2)

      if (p.n.clase === 'ausente') {
        ctx.fillStyle = this.rgb('fondo')
        ctx.fill()
        ctx.strokeStyle = this.rgb('suave', 0.8)
        ctx.lineWidth = 1.4
        ctx.stroke()
      } else {
        // Un borde del color del fondo separa el nodo de las líneas y de sus vecinos.
        ctx.strokeStyle = this.rgb('fondo')
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.fillStyle = p.n.clase === 'etiqueta' ? this.rgb('suave') : this.rgb(p.n.area)
        ctx.fill()
      }
      if (p.id === seleccionado) {
        ctx.beginPath()
        ctx.arc(x, y, r + 5.5, 0, Math.PI * 2)
        ctx.strokeStyle = this.rgb('texto')
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.strokeStyle = this.rgb('marca')
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    const puestos = this.nombresDeArea(k, tenue)
    this.rotulos(X, Y, escala, k, vivo, activo, resaltados != null, puestos)
  }

  /** El nombre de cada área, grande y suave, encima de su barrio. Se va al acercarse. */
  private nombresDeArea(k: number, tenue: number): Caja[] {
    const puestos: Caja[] = []
    const alfa = limitar((1.7 - k) / 0.7, 0, 1) * tenue
    if (alfa <= 0.2) return puestos
    const { ctx } = this
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.font = this.letra(700, 15)
    for (const area of AREAS) {
      let n = 0, x = 0, y = Infinity
      for (const p of this.puntos.values()) {
        if (p.n.clase !== 'nota' || p.n.area !== area) continue
        n++
        x += p.x
        y = Math.min(y, p.y - p.r)
      }
      if (n === 0) continue
      const cx = (x / n) * k + this.vista.x
      const cy = y * k + this.vista.y - 10
      const w = ctx.measureText(area).width / 2 + 4
      ctx.globalAlpha = alfa
      ctx.strokeStyle = this.rgb('fondo')
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.strokeText(area, cx, cy)
      ctx.fillStyle = this.rgb(area)
      ctx.fillText(area, cx, cy)
      if (alfa > 0.4) puestos.push([cx - w, cy - 19, cx + w, cy])
    }
    ctx.globalAlpha = 1
    return puestos
  }

  private letra(peso: number, px: number) {
    return `${peso} ${px}px "Plus Jakarta Sans Variable", system-ui, sans-serif`
  }

  /**
   * Los títulos, sin que se pisen: se colocan por importancia (el activo, sus vecinos,
   * los más conectados) y el que no cabe no sale hasta acercarse.
   */
  private rotulos(
    X: (p: Punto) => number,
    Y: (p: Punto) => number,
    escala: number,
    k: number,
    vivo: (id: string) => boolean,
    activo: string | null,
    buscando: boolean,
    puestos: Caja[],
  ) {
    const { ctx } = this
    const peso = (p: Punto) =>
      (p.id === activo ? 1e6 : 0) + (p.n.clase === 'nota' ? 100 : 0) + p.n.grado * 10
    const candidatos = [...this.puntos.values()]
      .filter((p) => vivo(p.id))
      .sort((a, b) => peso(b) - peso(a))
    // Con pocas notas hay sitio para nombrarlas todas desde lejos.
    const empuje = this.puntos.size < 80 ? 6 : 0
    const estorbos = candidatos.map((p) => ({ p, x: X(p), y: Y(p), r: p.r * escala + 1 }))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.lineJoin = 'round'

    for (const p of candidatos) {
      const px = X(p)
      const py = Y(p)
      // El elegido lleva un anillo: su título va por fuera.
      const r = p.r * escala + (p.id === this.opciones.seleccionado ? 11 : 5)
      if (px < -60 || px > this.ancho + 60 || py < -30 || py > this.alto + 30) continue
      const destacado = activo != null || buscando
      // De lejos solo se nombran los importantes; el resto va apareciendo al acercarse.
      const alfa = destacado ? 1 : limitar((k * (p.r + (p.n.clase === 'nota' ? 5 : 0)) - 6.5 + empuje) / 3, 0, 1)
      if (alfa < 0.05) continue

      const fuerte = p.id === activo || p.id === this.opciones.seleccionado
      ctx.font = this.letra(fuerte ? 700 : p.n.clase === 'nota' ? 600 : 500, fuerte ? 14 : 12)
      const maximo = fuerte ? 48 : 26
      const texto =
        (p.n.clase === 'etiqueta' ? '#' : '') +
        (p.n.titulo.length > maximo ? `${p.n.titulo.slice(0, maximo - 1).trimEnd()}…` : p.n.titulo)
      const w = ctx.measureText(texto).width / 2 + 4
      const h = fuerte ? 19 : 16
      // Debajo si se puede; si ahí hay otro nodo o título, encima o a un lado.
      const lados: Caja[] = [
        [px - w, py + r, px + w, py + r + h],
        [px - w, py - r - h, px + w, py - r],
        [px + r - 2, py - h / 2, px + r - 2 + w * 2, py + h / 2],
        [px - r + 2 - w * 2, py - h / 2, px - r + 2, py + h / 2],
      ]
      const libre = (c: Caja) => !puestos.some((o) => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1])
      const limpio = (c: Caja, soloNotas = false) =>
        libre(c) &&
        c[0] >= 4 &&
        c[2] <= this.ancho - 4 &&
        !estorbos.some(
          (o) => o.p !== p && (!soloNotas || o.p.n.clase === 'nota') && o.x + o.r > c[0] && o.x - o.r < c[2] && o.y + o.r > c[1] && o.y - o.r < c[3],
        )
      const orden = [p.lado ?? 0, 0, 1, 2, 3]
      let lado = orden.find((l) => limpio(lados[l]))
      // Una nota se nombra aunque pise una etiqueta; las que mandan, aunque pisen otra nota.
      if (lado == null && p.n.clase === 'nota') lado = orden.find((l) => limpio(lados[l], true))
      if (lado == null && (destacado || p.r >= 12)) lado = orden.find((l) => libre(lados[l]))
      if (lado == null) continue
      p.lado = lado
      const caja = lados[lado]
      puestos.push(caja)
      const x = (caja[0] + caja[2]) / 2
      const y = caja[1]

      ctx.globalAlpha = alfa
      ctx.strokeStyle = this.rgb('fondo', 0.92)
      ctx.lineWidth = 4
      ctx.strokeText(texto, x, y)
      ctx.fillStyle = this.rgb(p.n.clase === 'nota' || fuerte ? 'texto' : 'suave')
      ctx.fillText(texto, x, y)
    }
    ctx.globalAlpha = 1
  }
}
