import { hora12, toMinutes } from '../../lib/dates'
import { aHora, duracion } from '../../lib/planDia'
import { cx } from '../../lib/cx'
import { GrupoCampo } from '../ui/Field'
import { Pastilla } from '../ui/Pastilla'

const DURACIONES = [15, 30, 45, 60, 90, 120]

/** «1 h 30 min» no cabe en un sexto del ancho del celular; «1 h 30» sí. */
function corta(min: number): string {
  return min > 60 && min % 60 ? `${Math.floor(min / 60)} h ${min % 60}` : duracion(min)
}

/** Cuánto dura algo de Mi día. Con hora puesta dice de qué hora a qué hora va. */
export function ElegirDuracion({
  minutos,
  onChange,
  hora,
}: {
  minutos: number
  onChange: (min: number) => void
  hora: string
}) {
  const opciones = DURACIONES.includes(minutos)
    ? DURACIONES
    : [...DURACIONES, minutos].sort((a, b) => a - b)
  return (
    <GrupoCampo
      label="Cuánto dura"
      valor={
        hora
          ? `De ${hora12(hora)} a ${hora12(aHora((toMinutes(hora) + minutos) % 1440))}`
          : duracion(minutos)
      }
    >
      <div className={cx('grid gap-1.5 max-[350px]:grid-cols-3', opciones.length > 6 ? 'grid-cols-4' : 'grid-cols-6')}>
        {opciones.map((d) => (
          <Pastilla
            key={d}
            activa={d === minutos}
            aria-label={duracion(d)}
            className="!px-0"
            onClick={() => onChange(d)}
          >
            {corta(d)}
          </Pastilla>
        ))}
      </div>
    </GrupoCampo>
  )
}
