import { useMemo } from 'react'
import { FlaskConical } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { PanelSalud } from '../components/salud/PanelSalud'
import { saludMuestra } from '../data/saludMuestra'
import { formatFull, hora12, todayIso } from '../lib/dates'

/**
 * Vitrina de la pantalla de Salud con datos inventados. No sale en ningún menú: se abre
 * escribiendo `/#/salud-muestra`. Se borra cuando la de verdad tenga los datos del reloj.
 */
export function SaludMuestra() {
  const hoy = todayIso()
  const datos = useMemo(() => saludMuestra(hoy), [hoy])

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageHeader
        eyebrow={`${formatFull(hoy)}${datos.actualizado ? ` · Reloj, ${hora12(datos.actualizado)}` : ''}`}
        title="Salud"
      />
      <p className="flex items-center gap-2 rounded-2xl bg-warn-soft px-3.5 py-2.5 text-caption font-semibold text-content">
        <FlaskConical size={15} className="shrink-0 text-warn" aria-hidden />
        Muestra de diseño: estos datos son inventados.
      </p>
      <PanelSalud datos={datos} />
    </div>
  )
}
