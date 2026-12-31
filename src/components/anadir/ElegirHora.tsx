import { Clock } from 'lucide-react'
import { hora12 } from '../../lib/dates'
import { cx } from '../../lib/cx'
import { GrupoCampo, TextInput } from '../ui/Field'
import { Pastilla, PastillaSelector } from '../ui/Pastilla'

interface ElegirHoraProps {
  /** "15:30"; vacío = sin hora. */
  valor: string
  onChange: (hora: string) => void
  /** Hora de fin, solo para lo que la tiene (los eventos). */
  fin?: string
  onFin?: (hora: string) => void
}

function PastillaHora({
  valor,
  vacio,
  etiqueta,
  onChange,
}: {
  valor: string
  vacio: string
  etiqueta: string
  onChange: (hora: string) => void
}) {
  // Con ratón se deja el campo a la vista: en el computador la hora se escribe, y Safari ni
  // siquiera tiene un selector que abrir.
  if (window.matchMedia('(pointer: fine)').matches) {
    return (
      <TextInput
        type="time"
        value={valor}
        aria-label={etiqueta}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 min-w-0 !rounded-full !py-0 px-4"
      />
    )
  }
  return (
    <PastillaSelector
      tipo="time"
      activa={valor !== ''}
      valor={valor}
      etiqueta={valor ? `${etiqueta}: ${hora12(valor)}` : etiqueta}
      onChange={onChange}
    >
      {!valor && <Clock size={14} className="shrink-0" aria-hidden />}
      {valor ? hora12(valor) : vacio}
    </PastillaSelector>
  )
}

/** La hora, opcional: «Sin hora» es una elección a la vista y no una caja vacía. */
export function ElegirHora({ valor, onChange, fin = '', onFin }: ElegirHoraProps) {
  return (
    <GrupoCampo
      label="Hora"
      valor={valor && fin ? `De ${hora12(valor)} a ${hora12(fin)}` : undefined}
    >
      <div className={cx('grid gap-1.5', onFin && valor ? 'grid-cols-3' : 'grid-cols-2')}>
        <Pastilla activa={!valor} onClick={() => onChange('')}>
          Sin hora
        </Pastilla>
        <PastillaHora valor={valor} vacio="Elegir hora" etiqueta="Hora" onChange={onChange} />
        {/* Sin hora de inicio una hora de fin no significa nada. */}
        {onFin && valor && (
          <PastillaHora valor={fin} vacio="Termina" etiqueta="Hora de fin" onChange={onFin} />
        )}
      </div>
    </GrupoCampo>
  )
}
