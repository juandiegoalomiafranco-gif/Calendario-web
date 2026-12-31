import { useEffect, useState } from 'react'
import { GraduationCap, House } from 'lucide-react'
import {
  PERSONAL_AREA_META,
  PERSONAL_AREA_ORDER,
  TASK_KIND_META,
  TASK_KIND_ORDER,
  type PersonalArea,
  type TaskKind,
  type TaskScope,
  type Urgency,
} from '../../data/schoolTypes'
import { useSchoolConfig, useSchoolSetup, useTasks } from '../../hooks/useSchool'
import { avisar } from '../../lib/aviso'
import { todayIso } from '../../lib/dates'
import { diasDelPendiente } from '../../lib/diasRapidos'
import { classList } from '../../lib/school'
import { cx } from '../../lib/cx'
import { CampoTitulo } from '../anadir/CampoTitulo'
import { ElegirDia } from '../anadir/ElegirDia'
import { ElegirImportancia } from '../anadir/ElegirImportancia'
import { Button } from '../ui/Button'
import { Field, GrupoCampo, Select, TextArea } from '../ui/Field'
import { Pastilla } from '../ui/Pastilla'
import { Sheet } from '../ui/Sheet'

interface AddItemSheetProps {
  open: boolean
  onClose: () => void
  /** Materia a la que se asocia; si falta, el ítem queda como general. */
  classCode?: string
  /** Fecha propuesta (la de esa clase). */
  date?: string
  /** Tipo con el que abre el formulario. */
  initialKind?: TaskKind
  /** Con qué pestaña abre: colegio o personal. */
  initialScope?: TaskScope
  /** Oculta el selector colegio/personal (cuando ya se sabe de dónde viene). */
  lockScope?: boolean
}

/**
 * Formulario para programar algo: una tarea, examen, quiz o entrega de una clase,
 * o un pendiente personal de la casa. Lo que se guarda aquí aparece solo en
 * Pendientes, en Inicio y —si tiene fecha— en el Calendario, porque los dos tipos
 * comparten la misma tabla.
 */
export function AddItemSheet({
  open,
  onClose,
  classCode,
  date,
  initialKind = 'tarea',
  initialScope,
  lockScope = false,
}: AddItemSheetProps) {
  const { addTask } = useTasks()
  const { setup } = useSchoolSetup()
  const { config } = useSchoolConfig()
  const cls = classCode ? setup.classes[classCode] : undefined

  const defaultScope: TaskScope = initialScope ?? (classCode ? 'colegio' : 'personal')
  const [scope, setScope] = useState<TaskScope>(defaultScope)
  const [kind, setKind] = useState<TaskKind>(initialKind)
  const [area, setArea] = useState<PersonalArea>('casa')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [dueDate, setDueDate] = useState(date ?? '')
  const [urgency, setUrgency] = useState<Urgency>('normal')
  /**
   * Materia elegida a mano cuando el formulario no viene de una clase (Pendientes).
   * Sin esto, una tarea del colegio quedaba sin materia y no
   * aparecía en su clase ni en el horario.
   */
  const [materia, setMateria] = useState(classCode ?? '')

  // Al abrir para otra clase u otro día, el formulario arranca limpio.
  useEffect(() => {
    if (!open) return
    setScope(defaultScope)
    setKind(initialKind)
    setArea('casa')
    setTitle('')
    setDetail('')
    setDueDate(date ?? '')
    setUrgency(initialKind === 'examen' ? 'urgente' : 'normal')
    setMateria(classCode ?? '')
  }, [open, date, initialKind, defaultScope, classCode])

  const clean = title.trim()

  function save() {
    if (!clean) return
    addTask({
      scope,
      title: clean,
      detail: detail.trim() || undefined,
      dueDate: dueDate || undefined,
      urgency,
      kind: scope === 'colegio' ? kind : 'tarea',
      classCode: scope === 'colegio' ? (classCode ?? (materia || undefined)) : undefined,
      area: scope === 'personal' ? area : undefined,
    })
    avisar(scope === 'personal' ? 'Guardado en Pendientes, en Personal' : 'Guardado en Pendientes')
    onClose()
  }

  const titulo = cls
    ? `Añadir a ${cls.name}`
    : scope === 'personal'
      ? 'Nuevo pendiente personal'
      : 'Añadir pendiente'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={titulo}
      protegida={clean !== ''}
      footer={
        <Button
          variant="primary"
          size="lg"
          className="w-full justify-center"
          disabled={!clean}
          onClick={save}
        >
          Guardar
        </Button>
      }
    >
      <CampoTitulo
        value={title}
        onChange={setTitle}
        onEnter={save}
        placeholder={
          scope === 'personal'
            ? 'Sacar la ropa de la lavadora'
            : kind === 'examen'
              ? 'Examen de la unidad 3'
              : 'Terminar el taller'
        }
      />

      {!lockScope && !classCode && (
        <GrupoCampo label="¿De qué es?">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { value: 'colegio' as const, label: 'Colegio', Icon: GraduationCap },
                { value: 'personal' as const, label: 'Personal', Icon: House },
              ]
            ).map(({ value, label, Icon }) => (
              <Pastilla
                key={value}
                tono="primary"
                activa={scope === value}
                onClick={() => setScope(value)}
              >
                <Icon size={16} aria-hidden />
                {label}
              </Pastilla>
            ))}
          </div>
        </GrupoCampo>
      )}

      {scope === 'colegio' ? (
        <GrupoCampo label="¿Qué es?">
          <div className="grid grid-cols-4 gap-1.5">
            {TASK_KIND_ORDER.map((k) => {
              const meta = TASK_KIND_META[k]
              return (
                <button
                  key={k}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setKind(k)
                    // Un examen casi siempre es lo más urgente: se marca solo, y se puede cambiar.
                    if (k === 'examen') setUrgency('urgente')
                  }}
                  aria-pressed={kind === k}
                  className={cx(
                    'flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition-colors',
                    kind === k ? meta.color.solid : 'bg-surface-2 text-content-muted hover:text-content',
                  )}
                >
                  <meta.Icon size={17} aria-hidden />
                  {meta.label}
                </button>
              )
            })}
          </div>
        </GrupoCampo>
      ) : (
        <GrupoCampo label="¿De qué área?">
          <div className="grid grid-cols-4 gap-1.5">
            {PERSONAL_AREA_ORDER.map((a) => {
              const meta = PERSONAL_AREA_META[a]
              return (
                <button
                  key={a}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setArea(a)}
                  aria-pressed={area === a}
                  className={cx(
                    'flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition-colors',
                    area === a ? meta.color.solid : 'bg-surface-2 text-content-muted hover:text-content',
                  )}
                >
                  <meta.Icon size={17} aria-hidden />
                  {meta.label}
                </button>
              )
            })}
          </div>
        </GrupoCampo>
      )}

      {scope === 'colegio' && !classCode && (
        <Field label="¿De qué materia?">
          <Select value={materia} onChange={(e) => setMateria(e.target.value)}>
            <option value="">Sin materia</option>
            {classList(setup)
              .filter((c) => c.code)
              .map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
          </Select>
        </Field>
      )}

      <ElegirDia
        label="Fecha"
        valor={dueDate}
        onChange={setDueDate}
        dias={diasDelPendiente(todayIso(), scope === 'colegio' ? config : undefined)}
        sinFecha
      />

      <ElegirImportancia valor={urgency} onChange={setUrgency} />

      <Field label="Detalle (opcional)">
        <TextArea
          rows={2}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder={
            scope === 'personal'
              ? 'Lo que haya que tener en cuenta…'
              : 'Temas, páginas, qué hay que llevar…'
          }
        />
      </Field>
    </Sheet>
  )
}
