import { Plus } from 'lucide-react'
import { hora12 } from '../../lib/dates'
import { aHora, duracion, type Bloque } from '../../lib/planDia'

/**
 * Los ratos libres del día en una fila que se desliza: tocar uno abre la hoja con esa hora
 * ya puesta. En el computador esto lo hace la agenda, que ahí sí cabe entera.
 */
export function HuecosLibres({ bloques, onHueco }: { bloques: Bloque[]; onHueco: (desde: number, hasta: number) => void }) {
  const huecos = bloques.filter((b) => b.tipo === 'libre')
  if (huecos.length === 0) return null
  return (
    <section className="flex flex-col gap-2.5 lg:hidden">
      <h2 className="text-section text-content">Ratos libres</h2>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {huecos.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onHueco(b.desde, b.hasta)}
            className="flex min-h-14 shrink-0 items-center gap-3 rounded-[18px] border border-dashed border-line-strong py-2 pl-4 pr-3 text-left"
          >
            <span>
              <span className="block text-body font-semibold text-content">{duracion(b.hasta - b.desde)}</span>
              <span className="tabular block whitespace-nowrap text-caption text-content-muted">
                {hora12(aHora(b.desde))} a {hora12(aHora(b.hasta))}
              </span>
            </span>
            <Plus size={16} className="text-content-muted" aria-hidden />
            <span className="sr-only">Añadir algo en este rato</span>
          </button>
        ))}
      </div>
    </section>
  )
}
