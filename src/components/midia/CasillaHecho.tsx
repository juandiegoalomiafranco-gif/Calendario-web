import { Check } from 'lucide-react'
import { cx } from '../../lib/cx'

/** El círculo de tachar: lima cuando está hecho, como el resto de «lo activo». */
export function CasillaHecho({
  hecho,
  titulo,
  onClick,
}: {
  hecho: boolean
  titulo: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={hecho}
      aria-label={hecho ? `Marcar ${titulo} como pendiente` : `Marcar ${titulo} como hecho`}
      // En el celular la zona táctil crece a 44 px; el margen negativo evita que empuje.
      className="-m-2 grid h-11 w-11 shrink-0 place-items-center"
    >
      <span
        className={cx(
          'grid h-6 w-6 place-items-center rounded-full border-[1.5px] transition-colors',
          hecho
            ? 'border-brand bg-brand text-brand-on'
            : 'border-line-strong bg-surface text-transparent hover:border-content',
        )}
      >
        <Check size={14} strokeWidth={3} aria-hidden />
      </span>
    </button>
  )
}
