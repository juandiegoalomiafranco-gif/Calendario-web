import { useEffect, useMemo, useRef, useState } from 'react'
import { Maximize, Minus, Plus, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react'
import { LienzoGrafo, type LienzoRef, type Margen } from '../components/memoria/LienzoGrafo'
import { PanelNodo, PuntoNodo } from '../components/memoria/PanelNodo'
import { Button } from '../components/ui/Button'
import { useMemoria } from '../hooks/useMemoria'
import { useTheme } from '../hooks/useTheme'
import { cx } from '../lib/cx'
import { areaDe, AREAS, buscarEnTexto, colorArea, SIN_AREA, TIPO_NOTA } from '../lib/memoria'
import {
  alrededor,
  claveEnlace,
  construirGrafo,
  filtrarNotas,
  idAusente,
  indiceDeNotas,
  normalizar,
  recortar,
  type FiltroGrafo,
  type NodoGrafo,
} from '../lib/memoriaGrafo'

const FILTRO: FiltroGrafo = {
  areasOcultas: new Set(),
  tipo: null,
  etiquetas: true,
  ausentes: true,
  historicas: false,
}

/** Cuántos pasos se ven al enfocar un nodo: solo sus conexiones directas. */
const PASOS = 1
const RESULTADOS = 40
const VACIO: never[] = []

/** `lg` de Tailwind: a partir de ahí el panel va al lado y no abajo. */
function useAncho() {
  const [ancho, setAncho] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1024px)')
    const alCambiar = () => setAncho(m.matches)
    m.addEventListener('change', alCambiar)
    return () => m.removeEventListener('change', alCambiar)
  }, [])
  return ancho
}

/**
 * La memoria como un mapa: cada nota es un punto del color de su área y cada enlace, una
 * línea. Ocupa la pantalla entera (ver `PANTALLA_ENTERA` en AppShell); el buscador, los
 * filtros y la nota abierta flotan encima.
 */
export function Memoria() {
  const { notas: cargadas, cargando, error, recargar } = useMemoria()
  const notas = cargadas ?? VACIO
  const { resolved: tema } = useTheme()
  const enComputador = useAncho()

  const [filtro, setFiltro] = useState(FILTRO)
  const [elegido, setElegido] = useState<string | null>(null)
  const [foco, setFoco] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const lienzo = useRef<LienzoRef>(null)
  const campo = useRef<HTMLInputElement>(null)
  const cabecera = useRef<HTMLDivElement>(null)

  // --- Qué se ve ---
  const completo = useMemo(() => {
    const g = construirGrafo(filtrarNotas(notas, filtro))
    return recortar(
      g,
      (n) => n.clase === 'nota' || (n.clase === 'etiqueta' ? filtro.etiquetas : filtro.ausentes),
    )
  }, [notas, filtro])
  const grafo = useMemo(() => {
    if (!foco || !completo.nodos.some((n) => n.id === foco)) return completo
    const cerca = alrededor(completo, foco, PASOS)
    return recortar(completo, (n) => cerca.has(n.id))
  }, [completo, foco])

  const nodo = elegido ? grafo.nodos.find((n) => n.id === elegido) : undefined
  const indice = useMemo(() => indiceDeNotas(notas), [notas])

  const cuentas = useMemo(() => {
    const m = new Map<string, number>()
    for (const n of notas) {
      if (!filtro.historicas && n.estado === 'historico') continue
      if (filtro.tipo && n.tipo !== filtro.tipo) continue
      m.set(areaDe(n), (m.get(areaDe(n)) ?? 0) + 1)
    }
    return m
  }, [notas, filtro.historicas, filtro.tipo])
  const tipos = useMemo(() => [...new Set(notas.map((n) => n.tipo))].sort(), [notas])

  // --- Buscar: títulos y etiquetas al instante; dentro del texto, un momento después ---
  const consulta = normalizar(busqueda).replace(/^#/, '')
  const [enTexto, setEnTexto] = useState<{ q: string; ids: Set<string> }>({ q: '', ids: new Set() })
  useEffect(() => {
    if (consulta.length < 3) return
    let vigente = true
    const espera = setTimeout(() => {
      buscarEnTexto(consulta).then(
        (ids) => vigente && setEnTexto({ q: consulta, ids: new Set(ids) }),
        () => undefined, // sin red quedan los títulos, que ya están aquí
      )
    }, 300)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [consulta])

  const resultados = useMemo(() => {
    if (!consulta) {
      return grafo.nodos.filter((n) => n.clase === 'nota').sort((a, b) => b.grado - a.grado)
    }
    const puntaje = (n: NodoGrafo) => {
      const t = normalizar(n.titulo)
      if (t.startsWith(consulta)) return 3
      if (t.includes(consulta)) return 2
      if (n.nota?.etiquetas.some((e) => normalizar(e).includes(consulta))) return 1
      return enTexto.q === consulta && enTexto.ids.has(n.id) ? 0.5 : 0
    }
    return grafo.nodos
      .map((n) => ({ n, p: puntaje(n) }))
      .filter((x) => x.p > 0)
      .sort((a, b) => b.p - a.p || b.n.grado - a.n.grado)
      .map((x) => x.n)
  }, [grafo, consulta, enTexto])
  const resaltados = useMemo(
    () => (consulta ? new Set(resultados.map((n) => n.id)) : null),
    [consulta, resultados],
  )

  // --- Lo que tapan el buscador y el panel, para centrar en lo que queda a la vista ---
  const [medidas, setMedidas] = useState({ arriba: 120, alto: 700 })
  useEffect(() => {
    const el = cabecera.current
    if (!el?.parentElement) return
    // El buscador y la fila de áreas, sin contar la lista de resultados: al elegir uno se
    // cierra, y centrar contando con ella dejaba la nota detrás de la tarjeta.
    const medir = () =>
      setMedidas({
        arriba: el.offsetTop + (el.querySelector<HTMLElement>('label')?.offsetHeight ?? 48) + 52,
        alto: el.parentElement?.clientHeight ?? 700,
      })
    const o = new ResizeObserver(medir)
    o.observe(el)
    o.observe(el.parentElement)
    return () => o.disconnect()
  }, [])
  const margen: Margen = useMemo(
    () => ({
      arriba: medidas.arriba,
      derecha: enComputador && nodo ? 416 : 0,
      abajo: enComputador ? 0 : nodo ? medidas.alto * 0.42 + 92 : 148,
      izquierda: 0,
    }),
    [medidas, enComputador, nodo],
  )

  function ir(id: string) {
    setElegido(id)
    setBuscando(false)
    campo.current?.blur()
  }
  // Tras elegir, cuando el lienzo ya sabe cuánto tapa el panel. Enfocado no hace falta:
  // el lienzo encuadra solo el trozo de mapa que queda.
  useEffect(() => {
    if (elegido && !foco) lienzo.current?.centrar(elegido)
    // Quitar el enfoque enseña el mapa entero: no debe volver a centrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elegido])

  function cerrar() {
    setElegido(null)
    setFoco(null)
  }

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const escribiendo = (e.target as HTMLElement | null)?.matches?.('input, textarea, [contenteditable]')
      if (e.key === '/' && !escribiendo) {
        e.preventDefault()
        campo.current?.focus()
      } else if (e.key === 'Escape') {
        // De dentro hacia fuera: primero lo que se abrió de último.
        if (buscando || busqueda) {
          setBusqueda('')
          setBuscando(false)
          campo.current?.blur()
        } else if (filtrosAbiertos) setFiltrosAbiertos(false)
        else cerrar()
      }
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [buscando, busqueda, filtrosAbiertos])

  const alternarArea = (area: string) =>
    setFiltro((f) => {
      const areasOcultas = new Set(f.areasOcultas)
      if (!areasOcultas.delete(area)) areasOcultas.add(area)
      return { ...f, areasOcultas }
    })

  const visibles = grafo.nodos.filter((n) => n.clase === 'nota').length
  const areas = [...AREAS, SIN_AREA].filter((a) => a !== SIN_AREA || cuentas.has(a))
  const filtrosPuestos =
    (filtro.tipo ? 1 : 0) + (filtro.etiquetas ? 0 : 1) + (filtro.ausentes ? 0 : 1) + (filtro.historicas ? 1 : 0)

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <LienzoGrafo
        ref={lienzo}
        grafo={grafo}
        seleccionado={elegido}
        resaltados={resaltados}
        margen={margen}
        tema={tema}
        onSeleccionar={(id) => {
          setBuscando(false)
          setFiltrosAbiertos(false)
          if (id) ir(id)
          else setElegido(null)
        }}
      />

      <div
        ref={cabecera}
        className="pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 flex flex-col gap-2 lg:left-5 lg:right-auto lg:top-5 lg:w-[430px]"
      >
        <h1 className="sr-only">Memoria</h1>
        <div className="pointer-events-auto relative flex items-center gap-2">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface pl-4 pr-1.5 shadow-card focus-within:border-content">
            <Search size={17} className="shrink-0 text-content-muted" aria-hidden />
            <input
              ref={campo}
              type="text"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value)
                setBuscando(true)
              }}
              onFocus={() => {
                setBuscando(true)
                setFiltrosAbiertos(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && resultados[0]) ir(resultados[0].id)
              }}
              placeholder={notas.length ? `Buscar en ${visibles} notas` : 'Buscar en la memoria'}
              aria-label="Buscar en la memoria"
              enterKeyHint="search"
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-content outline-none placeholder:text-content-muted focus-visible:outline-none"
            />
            {(buscando || busqueda) && (
              <button
                type="button"
                aria-label="Cerrar la búsqueda"
                onClick={() => {
                  setBusqueda('')
                  setBuscando(false)
                }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-content-muted hover:text-content"
              >
                <X size={17} aria-hidden />
              </button>
            )}
          </label>
          <button
            type="button"
            aria-label="Filtros"
            aria-expanded={filtrosAbiertos}
            onClick={() => {
              setFiltrosAbiertos((v) => !v)
              setBuscando(false)
            }}
            className={cx(
              'relative grid h-12 w-12 shrink-0 place-items-center rounded-full border shadow-card transition-colors',
              filtrosAbiertos ? 'border-primary bg-primary text-primary-on' : 'border-line bg-surface text-content',
            )}
          >
            <SlidersHorizontal size={18} aria-hidden />
            {filtrosPuestos > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-xs font-bold text-brand-on">
                {filtrosPuestos}
              </span>
            )}
          </button>
        </div>

        {buscando ? (
          <div className="scroll-slim pointer-events-auto max-h-[min(46vh,420px)] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-surface p-2 shadow-lg">
            <p className="px-3 pb-1 pt-1.5 text-caption text-content-muted" aria-live="polite">
              {!consulta
                ? 'Las más conectadas'
                : resultados.length === 0
                  ? `Nada con «${busqueda.trim()}»`
                  : `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}`}
            </p>
            <ul>
              {resultados.slice(0, RESULTADOS).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => ir(n.id)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors hover:bg-surface-2"
                  >
                    <PuntoNodo nodo={n} />
                    <span className="min-w-0 flex-1 truncate text-body font-medium text-content">{n.titulo}</span>
                    <span className="shrink-0 text-caption text-content-muted">
                      {n.clase === 'nota'
                        ? consulta && !normalizar(n.titulo).includes(consulta) && !n.nota?.etiquetas.some((e) => normalizar(e).includes(consulta))
                          ? 'En el texto'
                          : n.area
                        : n.clase === 'etiqueta'
                          ? 'Etiqueta'
                          : 'Sin guardar'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : filtrosAbiertos ? (
          <div className="pointer-events-auto flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-lg">
            <div>
              <p className="mb-2 text-caption font-semibold text-content-muted">Tipo de nota</p>
              <div className="flex flex-wrap gap-1.5">
                {[null, ...tipos].map((t) => (
                  <button
                    key={t ?? 'todos'}
                    type="button"
                    aria-pressed={filtro.tipo === t}
                    onClick={() => setFiltro((f) => ({ ...f, tipo: t }))}
                    className={cx(
                      'h-9 rounded-full px-3.5 text-caption font-semibold transition-colors',
                      filtro.tipo === t ? 'bg-primary text-primary-on' : 'bg-surface-2 text-content hover:bg-surface-3',
                    )}
                  >
                    {t ? (TIPO_NOTA[t] ?? t) : 'Todas'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col">
              <Interruptor
                rotulo="Etiquetas"
                activo={filtro.etiquetas}
                onChange={(etiquetas) => setFiltro((f) => ({ ...f, etiquetas }))}
              />
              <Interruptor
                rotulo="Notas que faltan por guardar"
                activo={filtro.ausentes}
                onChange={(ausentes) => setFiltro((f) => ({ ...f, ausentes }))}
              />
              <Interruptor
                rotulo="Notas históricas"
                activo={filtro.historicas}
                onChange={(historicas) => setFiltro((f) => ({ ...f, historicas }))}
              />
            </div>
          </div>
        ) : (
          // Leyenda y filtro a la vez: el color dice el área y tocarla la quita del mapa.
          <div className="no-scrollbar pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-3 lg:mx-0 lg:w-max lg:flex-wrap lg:overflow-visible lg:px-0">
            {areas.map((a) => {
              const visible = !filtro.areasOcultas.has(a)
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={visible}
                  onClick={() => alternarArea(a)}
                  className={cx(
                    'flex h-9 shrink-0 items-center gap-2 rounded-full border border-line px-3 text-caption font-semibold transition-colors',
                    visible ? 'bg-surface text-content shadow-sm' : 'bg-surface-2 text-content-muted line-through',
                  )}
                >
                  <span
                    className={cx('h-2.5 w-2.5 rounded-full', !visible && 'opacity-35')}
                    style={{ backgroundColor: colorArea(a) }}
                  />
                  {a}
                  <span className="tabular font-medium text-content-muted">{cuentas.get(a) ?? 0}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Con una nota abierta en el celular no hay sitio: se acerca con los dedos. */}
      <div
        className={cx(
          'absolute right-3 z-10 lg:flex-col overflow-hidden rounded-full border border-line bg-surface shadow-card',
          'bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] lg:bottom-5 lg:left-5 lg:right-auto lg:flex',
          nodo || buscando ? 'hidden' : 'flex',
        )}
      >
        <Control rotulo="Acercar" Icon={Plus} onClick={() => lienzo.current?.acercar()} />
        <Control rotulo="Alejar" Icon={Minus} onClick={() => lienzo.current?.alejar()} />
        <Control rotulo="Ver todo" Icon={Maximize} onClick={() => lienzo.current?.encuadrar()} />
      </div>

      {nodo && (
        <PanelNodo
          nodo={nodo}
          grafo={completo}
          enfocado={foco === nodo.id}
          onCerrar={cerrar}
          onIr={(id) => {
            // Desde un mapa enfocado se puede saltar a algo que ahí no se ve.
            if (foco) setFoco(id)
            ir(id)
          }}
          onEnfocar={() => setFoco((f) => (f === nodo.id ? null : nodo.id))}
          resolver={(enlace) => {
            const clave = claveEnlace(enlace)
            const id = indice.get(clave) ?? idAusente(clave)
            return completo.nodos.some((n) => n.id === id) ? id : null
          }}
        />
      )}

      {grafo.nodos.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center px-8 text-center">
          <div className="pointer-events-auto flex max-w-xs flex-col items-center gap-3">
            {error ? (
              <>
                <p className="text-body text-content">{error}</p>
                <Button variant="primary" onClick={recargar}>
                  <RefreshCw size={15} aria-hidden />
                  Reintentar
                </Button>
              </>
            ) : cargando || !cargadas ? (
              <p className="animate-pulse text-body text-content-muted">Abriendo la memoria…</p>
            ) : notas.length === 0 ? (
              <p className="text-body text-content-muted">
                La memoria está vacía. Las notas saldrán aquí cuando se guarden.
              </p>
            ) : (
              <>
                <p className="text-body text-content">Con estos filtros no queda ninguna nota.</p>
                <Button variant="primary" onClick={() => setFiltro(FILTRO)}>
                  Quitar filtros
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Control({ rotulo, Icon, onClick }: { rotulo: string; Icon: typeof Plus; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center text-content transition-colors hover:bg-surface-2"
    >
      <Icon size={17} aria-hidden />
    </button>
  )
}

function Interruptor({
  rotulo,
  activo,
  onChange,
}: {
  rotulo: string
  activo: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onChange(!activo)}
      className="flex min-h-11 items-center justify-between gap-3 text-left text-body text-content"
    >
      {rotulo}
      <span className={cx('flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors', activo ? 'bg-brand' : 'bg-line-strong')}>
        <span className={cx('h-5 w-5 rounded-full bg-hero-to transition-transform', activo && 'translate-x-4')} />
      </span>
    </button>
  )
}
