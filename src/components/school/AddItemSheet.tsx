import { useEffect, useState } from 'react'
import { GraduationCap, House } from 'lucide-react'
import {
  PERSONAL_AREA_META,
  PERSONAL_AREA_ORDER,
  TASK_KIND_META,
  TASK_KIND_ORDER,
  URGENCY_META,
  URGENCY_ORDER,
  type PersonalArea,
  type Task,
  type TaskKind,
  type TaskScope,
  type Urgency,
} from '../../data/schoolTypes'
import { useSchoolSetup, useTasks } from '../../hooks/useSchool'
import { formatFull } from '../../lib/dates'
import { classList } from '../../lib/school'
import { cx } from '../../lib/cx'
import { Button } from '../ui/Button'
import { DateInput, Field, Select, TextArea, TextInput } from '../ui/Field'
import { Sheet } from '../ui/Sheet'
import { PedirAClaude, RespuestaDeClaude } from '../tasks/AyudaClaude'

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
  /** Pendiente que se edita; sin él, el formulario crea uno nuevo. */
  task?: Task
}

/**
 * Formulario para programar algo: una tarea, examen, quiz o entrega de una clase,
 * o un pendiente personal de la casa. Lo que se guarda aquí aparece solo en
 * Pendientes, en Inicio y —si tiene fecha— en el Calendario, porque los dos tipos
 * comparten la misma tabla. Con `task` sirve para editar uno que ya existe.
 */
export function AddItemSheet({
  open,
  onClose,
  classCode,
  date,
  initialKind = 'tarea',
  initialScope,
  lockScope = false,
  task,
}: AddItemSheetProps) {
  const { addTask, updateTask } = useTasks()
  const { setup } = useSchoolSetup()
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
   * Materia elegida a mano cuando el formulario no viene de una clase (el «+» de la
   * barra o Pendientes). Sin esto, una tarea del colegio quedaba sin materia y no
   * aparecía en su clase ni en el horario.
   */
  const [materia, setMateria] = useState(classCode ?? '')
  const [conClaude, setConClaude] = useState(false)
  const [pedido, setPedido] = useState('')

  // Al abrir para otra clase u otro día, el formulario arranca limpio.
  useEffect(() => {
    if (!open) return
    if (task) {
      setScope(task.scope)
      setKind(task.kind)
      setArea(task.area ?? 'casa')
      setTitle(task.title)
      setDetail(task.detail ?? '')
      setDueDate(task.dueDate ?? '')
      setUrgency(task.urgency)
      setMateria(task.classCode ?? '')
      setConClaude(task.claudePedido != null)
      setPedido(task.claudePedido ?? '')
      return
    }
    setConClaude(false)
    setPedido('')
    setScope(defaultScope)
    setKind(initialKind)
    setArea('casa')
    setTitle('')
    setDetail('')
    setDueDate(date ?? '')
    setUrgency(initialKind === 'examen' ? 'urgente' : 'normal')
    setMateria(classCode ?? '')
    // Solo el id: si la respuesta de Claude llega con el formulario abierto, el pendiente
    // cambia, y volver a llenarlo borraría lo que se está escribiendo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, date, initialKind, defaultScope, classCode, task?.id])

  /** Lo de Claude que hay que guardar; nada si no cambió, para no ponerlo otra vez en cola. */
  function cambioDeClaude(otraVersion: boolean): Partial<Task> {
    const nuevo = conClaude ? pedido.trim() : undefined
    if (!otraVersion && nuevo === task?.claudePedido) return {}
    return {
      claudePedido: nuevo,
      claudePedidoEn: new Date().toISOString(),
      claudeEstado: nuevo == null ? undefined : 'en_cola',
    }
  }

  function save(otraVersion = false) {
    const clean = title.trim()
    if (!clean) return
    const datos = {
      scope,
      title: clean,
      detail: detail.trim() || undefined,
      dueDate: dueDate || undefined,
      urgency,
      kind: scope === 'colegio' ? kind : 'tarea',
      classCode: scope === 'colegio' ? (classCode ?? (materia || undefined)) : undefined,
      area: scope === 'personal' ? area : undefined,
      ...cambioDeClaude(otraVersion),
    }
    if (task) updateTask({ ...task, ...datos })
    else addTask(datos)
    onClose()
  }

  const titulo = task
    ? 'Editar pendiente'
    : cls
      ? `Añadir a ${cls.name}`
      : scope === 'personal'
        ? 'Nuevo pendiente personal'
        : 'Añadir pendiente'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={titulo}
      subtitle={date ? formatFull(date) : undefined}
      footer={
        <Button variant="primary" size="lg" className="w-full justify-center" onClick={() => save()}>
          Guardar
        </Button>
      }
    >
      {task && <RespuestaDeClaude task={task} onOtraVersion={() => save(true)} />}

      {!lockScope && !classCode && (
        <Field label="¿De qué es?">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { value: 'colegio' as const, label: 'Colegio', Icon: GraduationCap },
                { value: 'personal' as const, label: 'Personal', Icon: House },
              ]
            ).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                aria-pressed={scope === value}
                className={cx(
                  'flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-[13px] font-bold transition-colors',
                  scope === value
                    ? 'bg-primary text-primary-on'
                    : 'bg-surface-2 text-content-muted hover:text-content',
                )}
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </Field>
      )}

      {scope === 'colegio' ? (
        <Field label="¿Qué es?">
          <div className="grid grid-cols-4 gap-1.5">
            {TASK_KIND_ORDER.map((k) => {
              const meta = TASK_KIND_META[k]
              return (
                <button
                  key={k}
                  type="button"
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
        </Field>
      ) : (
        <Field label="¿De qué área?">
          <div className="grid grid-cols-4 gap-1.5">
            {PERSONAL_AREA_ORDER.map((a) => {
              const meta = PERSONAL_AREA_META[a]
              return (
                <button
                  key={a}
                  type="button"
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
        </Field>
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

      <Field label="Título">
        <TextInput
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            scope === 'personal'
              ? 'Sacar la ropa de la lavadora'
              : kind === 'examen'
                ? 'Examen de la unidad 3'
                : 'Terminar el taller'
          }
          // Al editar no: el teclado taparía la respuesta de Claude.
          autoFocus={!task}
        />
      </Field>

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

      <PedirAClaude
        activo={conClaude}
        onActivo={setConClaude}
        pedido={pedido}
        onPedido={setPedido}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Fecha" hint="Con fecha aparece en el calendario.">
          <DateInput value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>

        <Field label="Importancia">
          <div className="flex flex-col gap-1.5">
            {URGENCY_ORDER.map((u) => {
              const meta = URGENCY_META[u]
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUrgency(u)}
                  aria-pressed={urgency === u}
                  className={cx(
                    'flex h-9 items-center gap-2 rounded-xl px-3 text-[13px] font-semibold transition-colors',
                    urgency === u ? meta.color.solid : 'bg-surface-2 text-content-muted',
                  )}
                >
                  <span
                    className={cx(
                      'h-2 w-2 rounded-full',
                      urgency === u ? 'bg-on-solid' : meta.color.dot,
                    )}
                  />
                  {meta.label}
                </button>
              )
            })}
          </div>
        </Field>
      </div>
    </Sheet>
  )
}
