import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { DayPlanItem } from '../../hooks/useDayPlan'
import { avisar } from '../../lib/aviso'
import { formatFull, todayIso } from '../../lib/dates'
import { paraCuando } from '../../lib/diasRapidos'
import { CampoTitulo } from '../anadir/CampoTitulo'
import { ElegirDuracion } from '../anadir/ElegirDuracion'
import { ElegirHora } from '../anadir/ElegirHora'
import { Button } from '../ui/Button'
import { Field, TextArea } from '../ui/Field'
import { Sheet } from '../ui/Sheet'

/** Lo que se está creando o editando. Con `id` es una edición. */
export type Borrador = Omit<DayPlanItem, 'id' | 'done'> & { id?: string; done?: boolean }

interface PlanSheetProps {
  borrador: Borrador | null
  onClose: () => void
  onSave: (b: Borrador) => void
  onRemove: (id: string) => void
}

/** Poner algo en el día: qué, a qué hora (o sin hora) y cuánto dura. */
export function PlanSheet({ borrador, onClose, onSave, onRemove }: PlanSheetProps) {
  const [titulo, setTitulo] = useState('')
  const [hora, setHora] = useState('')
  const [minutos, setMinutos] = useState(30)
  const [notas, setNotas] = useState('')

  useEffect(() => {
    if (!borrador) return
    setTitulo(borrador.title)
    setHora(borrador.start ?? '')
    setMinutos(borrador.durationMin)
    setNotas(borrador.notes ?? '')
  }, [borrador])

  const limpio = titulo.trim()

  function guardar() {
    if (!borrador || !limpio) return
    onSave({
      ...borrador,
      title: limpio,
      start: hora || undefined,
      durationMin: minutos,
      notes: notas.trim() || undefined,
    })
    const { id, date } = borrador
    const hoy = todayIso()
    avisar(
      id
        ? 'Cambios guardados'
        : date === hoy
          ? 'Guardado en Mi día'
          : `Guardado en Mi día, ${paraCuando(date, hoy)}`,
    )
    onClose()
  }

  return (
    <Sheet
      open={borrador != null}
      onClose={onClose}
      title={borrador?.id ? 'Editar' : 'Añadir al día'}
      subtitle={borrador ? formatFull(borrador.date) : undefined}
      protegida={!borrador?.id && limpio !== ''}
      footer={
        <div className="flex items-center gap-2">
          {borrador?.id && (
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                onRemove(borrador.id as string)
                avisar('Quitado de Mi día')
                onClose()
              }}
            >
              <Trash2 size={17} aria-hidden />
              Quitar
            </Button>
          )}
          <Button
            variant="primary"
            size="lg"
            className="flex-1 justify-center"
            disabled={!limpio}
            onClick={guardar}
          >
            Guardar
          </Button>
        </div>
      }
    >
      <CampoTitulo
        value={titulo}
        onChange={setTitulo}
        onEnter={guardar}
        placeholder="Repasar derivadas, salir a correr…"
        autoFocus={!borrador?.title}
      />

      <ElegirHora valor={hora} onChange={setHora} />

      <ElegirDuracion minutos={minutos} onChange={setMinutos} hora={hora} />

      <Field label="Nota (opcional)">
        <TextArea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Field>
    </Sheet>
  )
}
