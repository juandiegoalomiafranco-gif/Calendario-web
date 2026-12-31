import { URGENCY_META, URGENCY_ORDER, type Urgency } from '../../data/schoolTypes'
import { cx } from '../../lib/cx'
import { GrupoCampo } from '../ui/Field'
import { Pastilla } from '../ui/Pastilla'

/** Alta, media o baja, en una sola fila. */
export function ElegirImportancia({
  valor,
  onChange,
}: {
  valor: Urgency
  onChange: (u: Urgency) => void
}) {
  return (
    <GrupoCampo label="Importancia">
      <div className="grid grid-cols-3 gap-1.5">
        {URGENCY_ORDER.map((u) => (
          <Pastilla key={u} activa={valor === u} onClick={() => onChange(u)}>
            <span className={cx('h-2 w-2 shrink-0 rounded-full', URGENCY_META[u].color.dot)} aria-hidden />
            {URGENCY_META[u].label}
          </Pastilla>
        ))}
      </div>
    </GrupoCampo>
  )
}
