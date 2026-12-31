import { CalendarDays } from 'lucide-react'
import { formatFull, todayIso } from '../../lib/dates'
import { fechaCorta } from '../../lib/diasRapidos'
import { GrupoCampo } from '../ui/Field'
import { Pastilla, PastillaSelector } from '../ui/Pastilla'

interface ElegirDiaProps {
  label?: string
  /** YYYY-MM-DD; vacío = sin fecha. */
  valor: string
  onChange: (iso: string) => void
  /** Fechas a un toque (ver `lib/diasRapidos`). */
  dias: string[]
  /** Ofrece «Sin fecha». Si no, la fecha es obligatoria y no se puede vaciar. */
  sinFecha?: boolean
}

/** El día, con lo de siempre a un toque y el calendario del sistema para lo demás. */
export function ElegirDia({ label = 'Cuándo', valor, onChange, dias, sinFecha }: ElegirDiaProps) {
  const hoy = todayIso()
  const otra = valor !== '' && !dias.includes(valor)
  return (
    <GrupoCampo
      label={label}
      valor={valor ? formatFull(valor) : 'Con fecha sale en el calendario'}
    >
      <div className="grid grid-cols-4 gap-1.5">
        {sinFecha && (
          <Pastilla activa={valor === ''} onClick={() => onChange('')}>
            Sin fecha
          </Pastilla>
        )}
        {dias.map((d) => (
          <Pastilla key={d} activa={valor === d} onClick={() => onChange(d)}>
            {fechaCorta(d, hoy)}
          </Pastilla>
        ))}
        <PastillaSelector
          tipo="date"
          activa={otra}
          valor={valor}
          etiqueta={otra ? `Otra fecha: ${formatFull(valor)}` : 'Elegir otra fecha'}
          // El calendario del iPhone trae «Restablecer», que lo deja vacío. Donde la fecha es
          // obligatoria se ignora: un evento sin fecha no se puede subir y atascaba la cola
          // de sincronización.
          onChange={(v) => (v || sinFecha) && onChange(v)}
        >
          {!otra && <CalendarDays size={14} className="shrink-0" aria-hidden />}
          {otra ? fechaCorta(valor, hoy) : 'Elegir'}
        </PastillaSelector>
      </div>
    </GrupoCampo>
  )
}
