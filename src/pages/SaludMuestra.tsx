import { useMemo, useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { WeekStrip } from '../components/inicio/WeekStrip'
import { PanelSalud } from '../components/salud/PanelSalud'
import { Saludo } from '../components/salud/Saludo'
import { saludMuestra } from '../data/saludMuestra'
import { todayIso } from '../lib/dates'

/**
 * Vitrina de la pantalla de Salud con datos inventados. No sale en ningún menú: se abre
 * escribiendo `/#/salud-muestra`. Se borra cuando la de verdad tenga los datos del reloj.
 */
export function SaludMuestra() {
  const hoy = todayIso()
  const [dia, setDia] = useState(hoy)
  const datos = useMemo(() => saludMuestra(hoy, dia), [hoy, dia])

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <Saludo fecha={dia} actualizado={dia === hoy ? datos.actualizado : undefined} />
      <p className="flex items-center gap-2 rounded-2xl bg-warn-soft px-3.5 py-2.5 text-caption font-semibold text-content">
        <FlaskConical size={15} className="shrink-0 text-warn" aria-hidden />
        Muestra de diseño: estos datos son inventados.
      </p>
      <WeekStrip
        selected={dia}
        today={hoy}
        // De mañana todavía no hay nada que medir: se queda en hoy.
        onSelect={(d) => setDia(d > hoy ? hoy : d)}
        sinClase={(d) => d > hoy}
        ocupado={(d) => datos.entrenos.some((e) => e.fecha === d)}
      />
      <PanelSalud datos={datos} />
    </div>
  )
}
