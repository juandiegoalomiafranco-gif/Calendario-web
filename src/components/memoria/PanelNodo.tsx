import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Focus, X } from 'lucide-react'
import { useTextoNota } from '../../hooks/useMemoria'
import { colorArea, TIPO_NOTA } from '../../lib/memoria'
import type { Grafo, NodoGrafo } from '../../lib/memoriaGrafo'
import { cx } from '../../lib/cx'
import { formatFull, todayIso } from '../../lib/dates'
import { Button } from '../ui/Button'
import { NotaMarkdown } from './NotaMarkdown'

interface Props {
  nodo: NodoGrafo
  grafo: Grafo
  enfocado: boolean
  onCerrar: () => void
  onIr: (id: string) => void
  onEnfocar: () => void
  /** Título de un [[enlace]] → id del nodo, si está a la vista. */
  resolver: (enlace: string) => string | null
}

/**
 * Lo que hay detrás de un nodo. En el computador, una columna a la derecha; en el
 * celular, una tarjeta sobre la barra que deja ver el mapa y se puede agrandar.
 */
export function PanelNodo({ nodo, grafo, enfocado, onCerrar, onIr, onEnfocar, resolver }: Props) {
  const [grande, setGrande] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const { texto, error } = useTextoNota(nodo.nota)

  useEffect(() => caja.current?.scrollTo({ top: 0 }), [nodo.id])

  const conectados = [...(grafo.vecinos.get(nodo.id) ?? [])]
    .map((id) => grafo.nodos.find((n) => n.id === id))
    .filter((n): n is NodoGrafo => !!n)
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
  const notas = conectados.filter((n) => n.clase !== 'etiqueta')
  const etiquetas = conectados.filter((n) => n.clase === 'etiqueta')
  const clase =
    nodo.clase === 'etiqueta' ? 'Etiqueta' : nodo.clase === 'ausente' ? 'Todavía no está en la memoria' : null

  return (
    <aside
      aria-label={nodo.titulo}
      className={cx(
        'absolute z-20 flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-lg',
        'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] transition-[height] duration-300 ease-out',
        grande ? 'h-[calc(100%-env(safe-area-inset-top)-env(safe-area-inset-bottom)-6.75rem)]' : 'h-[42%]',
        'lg:inset-y-4 lg:left-auto lg:right-4 lg:h-auto lg:w-[400px]',
      )}
    >
      <div className="flex items-start gap-1 px-5 pb-3 pt-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-caption text-content-muted">
            {nodo.nota && (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorArea(nodo.area) }} />
            )}
            <span className="truncate">
              {clase ?? `${nodo.area} · ${TIPO_NOTA[nodo.nota?.tipo ?? ''] ?? nodo.nota?.tipo}`}
              {nodo.nota?.estado === 'historico' && ' · Histórica'}
              {nodo.nota?.estado === 'borrador' && ' · Borrador'}
            </span>
          </p>
          <h2 className="mt-0.5 text-lg font-semibold leading-6 tracking-tight text-content">
            {nodo.clase === 'etiqueta' && '#'}
            {nodo.titulo}
          </h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="-mr-1 lg:hidden"
          aria-label={grande ? 'Hacer más pequeña' : 'Ver completa'}
          onClick={() => setGrande((g) => !g)}
        >
          {grande ? <ChevronDown size={19} aria-hidden /> : <ChevronUp size={19} aria-hidden />}
        </Button>
        <Button variant="ghost" size="icon" className="-mr-2" aria-label="Cerrar" onClick={onCerrar}>
          <X size={19} aria-hidden />
        </Button>
      </div>

      <div ref={caja} className="scroll-slim flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={enfocado ? 'primary' : 'outline'} size="sm" aria-pressed={enfocado} onClick={onEnfocar}>
            <Focus size={14} aria-hidden />
            {enfocado ? 'Ver todo el mapa' : 'Ver solo sus conexiones'}
          </Button>
          {etiquetas.map((e) => (
            <Button key={e.id} variant="secondary" size="sm" onClick={() => onIr(e.id)}>
              #{e.titulo}
            </Button>
          ))}
        </div>

        {nodo.nota && (
          <div>
            {error ? (
              <p className="text-body text-danger">{error}</p>
            ) : texto === undefined ? (
              <div className="flex animate-pulse flex-col gap-2.5" aria-label="Cargando la nota">
                {[92, 100, 78, 96, 60].map((w) => (
                  <span key={w} className="h-3 rounded-full bg-surface-3" style={{ width: `${w}%` }} />
                ))}
              </div>
            ) : (
              <NotaMarkdown
                titulo={nodo.titulo}
                texto={texto}
                onEnlace={(e) => {
                  const id = resolver(e)
                  return id ? () => onIr(id) : null
                }}
              />
            )}
          </div>
        )}
        {nodo.clase === 'ausente' && (
          <p className="text-body text-content-muted">
            Hay notas que la mencionan, pero su contenido aún no se ha guardado en la memoria.
          </p>
        )}

        {notas.length > 0 && (
          <section>
            <h3 className="mb-1 text-caption font-semibold text-content-muted">
              {nodo.clase === 'nota' ? 'Conectada con' : 'Aparece en'}
            </h3>
            <ul className="-mx-2">
              {notas.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onIr(n.id)}
                    className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-2 text-left text-body font-medium text-content transition-colors hover:bg-surface-2"
                  >
                    <PuntoNodo nodo={n} />
                    <span className={cx('min-w-0 flex-1 truncate', n.clase === 'ausente' && 'text-content-muted')}>
                      {n.titulo}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {nodo.nota && (
          <p className="text-caption text-content-muted">
            Actualizada el {formatFull(todayIso(new Date(nodo.nota.actualizado_en)))}
          </p>
        )}
      </div>
    </aside>
  )
}

/** El mismo símbolo que en el mapa: círculo la nota, rombo la etiqueta, hueco la ausente. */
export function PuntoNodo({ nodo }: { nodo: NodoGrafo }) {
  return (
    <span
      aria-hidden
      className={cx(
        'h-2.5 w-2.5 shrink-0',
        nodo.clase === 'etiqueta' ? 'rotate-45 rounded-[2px] bg-content-muted' : 'rounded-full',
        nodo.clase === 'ausente' && 'border-[1.5px] border-content-muted',
      )}
      style={nodo.clase === 'nota' ? { backgroundColor: colorArea(nodo.area) } : undefined}
    />
  )
}
