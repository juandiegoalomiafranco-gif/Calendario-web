import { useEffect, useState } from 'react'
import { Bookmark, CalendarDays, ExternalLink, Trash2 } from 'lucide-react'
import {
  EVENT_TYPE_META,
  EVENT_TYPE_ORDER,
  useCalendarEvents,
  type CalendarEvent,
  type EventType,
} from '../../hooks/useCalendarEvents'
import { avisar } from '../../lib/aviso'
import { todayIso } from '../../lib/dates'
import { diasDelPlan, paraCuando } from '../../lib/diasRapidos'
import { useGoogle } from '../../hooks/useGoogle'
import { cx } from '../../lib/cx'
import { CampoTitulo } from '../anadir/CampoTitulo'
import { ElegirDia } from '../anadir/ElegirDia'
import { ElegirHora } from '../anadir/ElegirHora'
import { Button } from '../ui/Button'
import { Field, GrupoCampo, TextArea, TextInput } from '../ui/Field'
import { Sheet } from '../ui/Sheet'

interface EventSheetProps {
  open: boolean
  onClose: () => void
  /** Fecha propuesta al crear. */
  date: string
  /** Si viene, se edita ese evento en vez de crear uno nuevo. */
  event?: CalendarEvent | null
}

/**
 * Crear o editar un evento. Aquí está el marcador de «importante»: lo destaca en la
 * rejilla del calendario y lo sube a la tarjeta de eventos importantes del inicio.
 */
export function EventSheet({ open, onClose, date, event }: EventSheetProps) {
  const { addEvent, updateEvent, removeEvent } = useCalendarEvents()
  const { conectado } = useGoogle()
  const isEdit = event != null

  const [title, setTitle] = useState('')
  const [type, setType] = useState<EventType>('personal')
  const [when, setWhen] = useState(date)
  const [time, setTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [important, setImportant] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(event?.title ?? '')
    setType(event?.type ?? 'personal')
    setWhen(event?.date ?? date)
    setTime(event?.time ?? '')
    setEndTime(event?.endTime ?? '')
    setLocation(event?.location ?? '')
    setNotes(event?.notes ?? '')
    setImportant(event?.important ?? false)
  }, [open, event, date])

  const clean = title.trim()

  function save() {
    if (!clean) return
    const payload = {
      date: when,
      title: clean,
      type,
      important,
      time: time || undefined,
      // Sin hora de inicio una hora de fin no significa nada.
      endTime: time && endTime ? endTime : undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      // Si se movió el inicio más allá del último día, el evento vuelve a ser de un día.
      endDate: event?.endDate && event.endDate > when ? event.endDate : undefined,
    }
    // Se parte del evento original para no perder de dónde viene (source) ni sus enlaces.
    if (isEdit && event) updateEvent({ ...event, ...payload })
    else addEvent(payload)
    avisar(isEdit ? 'Cambios guardados' : `Guardado en el Calendario, ${paraCuando(when, todayIso())}`)
    onClose()
  }

  const enlaceGoogle = event?.googleLink
  // Borrarlo aquí lo borra también en Google Calendar si el evento está (o va a estar) allí.
  const avisoBorrado =
    isEdit &&
    event?.source !== 'colegio' &&
    (event?.source === 'google' || conectado)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar evento' : 'Nuevo evento'}
      protegida={!isEdit && clean !== ''}
      footer={
        <div className="flex gap-2">
          {isEdit && event && (
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                removeEvent(event.id)
                avisar('Evento borrado')
                onClose()
              }}
            >
              <Trash2 size={16} aria-hidden />
              Borrar
            </Button>
          )}
          <Button
            variant="primary"
            size="lg"
            className="flex-1 justify-center"
            disabled={!clean}
            onClick={save}
          >
            Guardar
          </Button>
        </div>
      }
    >
      <CampoTitulo
        // Al editar no se abre el teclado: casi siempre se entra a mirar o a cambiar la hora.
        autoFocus={!isEdit}
        value={title}
        onChange={setTitle}
        onEnter={save}
        placeholder="Cita con el ortodoncista"
      />

      <ElegirDia valor={when} onChange={setWhen} dias={diasDelPlan(todayIso())} />

      <ElegirHora valor={time} onChange={setTime} fin={endTime} onFin={setEndTime} />

      <GrupoCampo label="Tipo de evento">
        <div className="grid grid-cols-3 gap-1.5">
          {EVENT_TYPE_ORDER.map((t) => {
            const meta = EVENT_TYPE_META[t]
            return (
              <button
                key={t}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setType(t)}
                aria-pressed={type === t}
                className={cx(
                  'flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition-colors',
                  type === t ? meta.color.solid : 'bg-surface-2 text-content-muted hover:text-content',
                )}
              >
                <meta.Icon size={17} aria-hidden />
                {meta.label}
              </button>
            )
          })}
        </div>
      </GrupoCampo>

      <Field label="Lugar (opcional)">
        <TextInput
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Consultorio, casa de…"
        />
      </Field>

      <Field label="Notas (opcional)">
        <TextArea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dirección, qué llevar…"
        />
      </Field>

      {enlaceGoogle && (
        <div className="flex flex-wrap gap-2">
          <a
            href={enlaceGoogle}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-content transition-colors hover:bg-surface-2"
          >
            <CalendarDays size={15} aria-hidden />
            Abrir en Google Calendar
            <ExternalLink size={13} className="text-content-subtle" aria-hidden />
          </a>
        </div>
      )}

      {/* El marcador que pediste: deja el evento señalado en el calendario */}
      <button
        type="button"
        onClick={() => setImportant((v) => !v)}
        aria-pressed={important}
        className={cx(
          'flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition-colors',
          important
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-line bg-surface-2 text-content-muted hover:text-content',
        )}
      >
        <Bookmark
          size={18}
          strokeWidth={2.2}
          className={cx(important && 'fill-current')}
          aria-hidden
        />
        <span className="min-w-0">
          <span className="block text-sm font-bold">Marcar como importante</span>
          <span className="block text-xs opacity-80">
            Se destaca en el calendario y aparece en el inicio.
          </span>
        </span>
      </button>

      {avisoBorrado && (
        <p className="text-xs leading-relaxed text-content-subtle">
          Si lo borras, también se borra de Google Calendar el lunes (o antes, si tocas
          «Sincronizar ahora» en Ajustes).
        </p>
      )}
    </Sheet>
  )
}
