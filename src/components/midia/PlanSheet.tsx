import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { DayPlanItem } from '../../hooks/useDayPlan'
import { formatFull, hora12, toMinutes } from '../../lib/dates'
import { aHora, duracion } from '../../lib/planDia'
import { cx } from '../../lib/cx'
import { Button } from '../ui/Button'
import { Field, TextArea, TextInput } from '../ui/Field'
import { Sheet } from '../ui/Sheet'

/** Lo que se está creando o editando. Con `id` es una edición. */
export type Borrador = Omit<DayPlanItem, 'id' | 'done'> & { id?: string; done?: boolean }

const DURACIONES = [15, 30, 45, 60, 90, 120]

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

  const opciones = DURACIONES.includes(minutos)
    ? DURACIONES
    : [...DURACIONES, minutos].sort((a, b) => a - b)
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
    onClose()
  }

  return (
    <Sheet
      open={borrador != null}
      onClose={onClose}
      title={borrador?.id ? 'Editar' : 'Añadir al día'}
      subtitle={borrador ? formatFull(borrador.date) : undefined}
      footer={
        <div className="flex items-center gap-2">
          {borrador?.id && (
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                onRemove(borrador.id as string)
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
      <Field label="Qué vas a hacer">
        <TextInput
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Repasar derivadas, salir a correr…"
          autoFocus={!borrador?.title}
        />
      </Field>

      <div className="flex items-end gap-2">
        <Field label="Hora" className="flex-1">
          <TextInput type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
        </Field>
        <Button
          variant={hora ? 'outline' : 'primary'}
          size="lg"
          aria-pressed={!hora}
          onClick={() => setHora('')}
        >
          Sin hora
        </Button>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs font-semibold text-content-muted">Cuánto dura</legend>
        <div className="grid grid-cols-3 gap-2">
          {opciones.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === minutos}
              onClick={() => setMinutos(d)}
              className={cx(
                'h-10 rounded-full border text-sm font-semibold transition-colors',
                d === minutos
                  ? 'border-brand bg-brand text-brand-on'
                  : 'border-line bg-surface text-content hover:bg-surface-2',
              )}
            >
              {duracion(d)}
            </button>
          ))}
        </div>
        {hora && (
          <p className="mt-1 text-caption text-content-muted">
            De {hora12(hora)} a {hora12(aHora((toMinutes(hora) + minutos) % 1440))}
          </p>
        )}
      </fieldset>

      <Field label="Nota (opcional)">
        <TextArea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Field>
    </Sheet>
  )
}
