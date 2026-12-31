import { useRef, useState } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import {
  Bookmark,
  BookOpen,
  CalendarPlus,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  House,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import {
  PERSONAL_AREA_META,
  PERSONAL_AREA_ORDER,
  type PersonalArea,
  type Urgency,
} from '../data/schoolTypes'
import {
  EVENT_TYPE_META,
  EVENT_TYPE_ORDER,
  useCalendarEvents,
  type EventType,
} from '../hooks/useCalendarEvents'
import { useDayPlan } from '../hooks/useDayPlan'
import { useSchoolConfig, useSchoolSetup, useTasks } from '../hooks/useSchool'
import { avisar } from '../lib/aviso'
import { cx } from '../lib/cx'
import { esFechaIso, todayIso } from '../lib/dates'
import { diasDelPendiente, diasDelPlan, paraCuando } from '../lib/diasRapidos'
import { classList } from '../lib/school'
import { CampoTitulo } from './anadir/CampoTitulo'
import { ElegirDia } from './anadir/ElegirDia'
import { ElegirDuracion } from './anadir/ElegirDuracion'
import { ElegirHora } from './anadir/ElegirHora'
import { ElegirImportancia } from './anadir/ElegirImportancia'
import { Aviso } from './ui/Aviso'
import { Button } from './ui/Button'
import { Field, GrupoCampo, Select, TextArea, TextInput } from './ui/Field'
import { Pastilla } from './ui/Pastilla'
import { Sheet } from './ui/Sheet'

type Tipo = 'midia' | 'tarea' | 'examen' | 'entrega' | 'personal' | 'evento'

const TIPOS: { id: Tipo; label: string; Icon: LucideIcon; color: string; ejemplo: string }[] = [
  { id: 'midia', label: 'Mi día', Icon: Sun, color: 'text-cat-orange', ejemplo: '¿Qué vas a hacer?' },
  { id: 'tarea', label: 'Tarea', Icon: ClipboardCheck, color: 'text-cat-blue', ejemplo: 'Terminar el taller' },
  { id: 'examen', label: 'Examen', Icon: GraduationCap, color: 'text-cat-rose', ejemplo: 'Examen de la unidad 3' },
  { id: 'entrega', label: 'Entrega', Icon: BookOpen, color: 'text-cat-teal', ejemplo: 'Entregar el ensayo' },
  { id: 'personal', label: 'Personal', Icon: House, color: 'text-cat-amber', ejemplo: 'Sacar la ropa de la lavadora' },
  { id: 'evento', label: 'Evento', Icon: CalendarPlus, color: 'text-cat-violet', ejemplo: 'Cita con el ortodoncista' },
]

/** Lo que casi seguro se quiere añadir según la pantalla desde la que se toca el «+». */
function tipoSegunPantalla(ruta: string): Tipo {
  if (/^\/(colegio|clases|pendientes)(\/|$)/.test(ruta)) return 'tarea'
  if (ruta === '/calendario') return 'evento'
  return 'midia'
}

/**
 * Lo que abre el «+» de la barra: una sola hoja para añadir cualquier cosa. Se escribe ya,
 * y el tipo, el día y lo demás son toques; lo que casi nunca se llena va en «Más detalles».
 *
 * Lleva también el aviso de guardado: la barra que lo monta está en todas las pantallas.
 */
export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {/* Se monta al abrir y no antes: nace limpio y con el tipo de la pantalla en que se
          está, y el foco entra en el mismo toque, que es cuando iOS deja abrir el teclado. */}
      {open && <Formulario onClose={onClose} />}
      <Aviso />
    </>
  )
}

function Formulario({ onClose }: { onClose: () => void }) {
  const { pathname, search } = useLocation()
  const hoy = todayIso()
  // Si en Mi día o en el Calendario se está mirando otro día, lo nuevo es para ese.
  const pedido = new URLSearchParams(search).get('d')
  const diaALaVista = esFechaIso(pedido) ? pedido : undefined
  const claseALaVista = matchPath('/colegio/clase/:code/*', pathname)?.params.code

  const { addTask } = useTasks()
  const { addEvent } = useCalendarEvents()
  const { setup } = useSchoolSetup()
  const { config } = useSchoolConfig()

  const [tipo, setTipo] = useState<Tipo>(() => tipoSegunPantalla(pathname))
  const [titulo, setTitulo] = useState('')
  /** `null` = no la ha tocado y manda la que toque por el tipo; '' = eligió «Sin fecha». */
  const [fechaElegida, setFecha] = useState<string | null>(null)
  const [hora, setHora] = useState('')
  const [horaFin, setHoraFin] = useState('')
  const [minutos, setMinutos] = useState(30)
  const [materia, setMateria] = useState(claseALaVista ?? '')
  const [esQuiz, setEsQuiz] = useState(false)
  const [area, setArea] = useState<PersonalArea>('casa')
  const [importanciaElegida, setImportancia] = useState<Urgency | null>(null)
  const [conDetalles, setConDetalles] = useState(false)
  const [nota, setNota] = useState('')
  const [lugar, setLugar] = useState('')
  const [tipoEvento, setTipoEvento] = useState<EventType>('personal')
  const [importante, setImportante] = useState(false)
  const detalles = useRef<HTMLDivElement>(null)

  const esColegio = tipo === 'tarea' || tipo === 'examen' || tipo === 'entrega'
  const esPendiente = esColegio || tipo === 'personal'
  const fecha = esPendiente
    ? (fechaElegida ?? diaALaVista ?? '')
    : fechaElegida || diaALaVista || hoy
  // Un examen casi siempre es lo más urgente: sale marcado solo, y se puede cambiar.
  const importancia = importanciaElegida ?? (tipo === 'examen' ? 'urgente' : 'normal')
  const { addItem } = useDayPlan(fecha)
  const limpio = titulo.trim()

  /*
   * Guarda exactamente lo mismo que los formularios de cada pantalla (PlanSheet,
   * AddItemSheet y EventSheet): si cambia uno, cambia aquí también.
   */
  function guardar() {
    if (!limpio) return
    const texto = nota.trim() || undefined
    if (tipo === 'midia') {
      addItem({ date: fecha, title: limpio, start: hora || undefined, durationMin: minutos, notes: texto })
      avisar(fecha === hoy ? 'Guardado en Mi día' : `Guardado en Mi día, ${paraCuando(fecha, hoy)}`)
    } else if (tipo === 'evento') {
      addEvent({
        date: fecha,
        title: limpio,
        type: tipoEvento,
        important: importante,
        time: hora || undefined,
        endTime: hora && horaFin ? horaFin : undefined,
        location: lugar.trim() || undefined,
        notes: texto,
      })
      avisar(`Guardado en el Calendario, ${paraCuando(fecha, hoy)}`)
    } else {
      addTask({
        scope: esColegio ? 'colegio' : 'personal',
        title: limpio,
        detail: texto,
        dueDate: fecha || undefined,
        urgency: importancia,
        kind: !esColegio ? 'tarea' : tipo === 'examen' && esQuiz ? 'quiz' : (tipo as 'tarea' | 'examen' | 'entrega'),
        classCode: esColegio ? materia || undefined : undefined,
        area: esColegio ? undefined : area,
      })
      // Pendientes abre en la pestaña Colegio: sin decirlo, lo personal parecía perdido.
      avisar(esColegio ? 'Guardado en Pendientes' : 'Guardado en Pendientes, en Personal')
    }
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Añadir"
      protegida={limpio !== ''}
      footer={
        <Button
          variant="primary"
          size="lg"
          className="w-full justify-center"
          disabled={!limpio}
          onClick={guardar}
        >
          Guardar
        </Button>
      }
    >
      <CampoTitulo
        value={titulo}
        onChange={setTitulo}
        onEnter={guardar}
        placeholder={TIPOS.find((t) => t.id === tipo)?.ejemplo}
      />

      <div role="group" aria-label="Qué es" className="grid grid-cols-3 gap-1.5">
        {TIPOS.map(({ id, label, Icon, color }) => (
          <Pastilla key={id} tono="primary" activa={tipo === id} onClick={() => setTipo(id)}>
            <Icon size={16} className={cx('shrink-0', tipo !== id && color)} aria-hidden />
            {label}
          </Pastilla>
        ))}
      </div>

      <ElegirDia
        valor={fecha}
        onChange={setFecha}
        dias={esPendiente ? diasDelPendiente(hoy, esColegio ? config : undefined) : diasDelPlan(hoy)}
        sinFecha={esPendiente}
      />

      {!esPendiente && (
        <ElegirHora
          valor={hora}
          onChange={setHora}
          fin={horaFin}
          onFin={tipo === 'evento' ? setHoraFin : undefined}
        />
      )}

      {tipo === 'midia' && <ElegirDuracion minutos={minutos} onChange={setMinutos} hora={hora} />}

      {esColegio && (
        <div className="flex items-end gap-1.5">
          <Field label="Materia" className="flex-1">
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
          {tipo === 'examen' && (
            <Pastilla activa={esQuiz} className="px-4" onClick={() => setEsQuiz((v) => !v)}>
              Es un quiz
            </Pastilla>
          )}
        </div>
      )}

      {tipo === 'personal' && (
        <GrupoCampo label="Área">
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
            {PERSONAL_AREA_ORDER.map((a) => (
              <Pastilla key={a} activa={area === a} className="shrink-0 px-3.5" onClick={() => setArea(a)}>
                {PERSONAL_AREA_META[a].label}
              </Pastilla>
            ))}
          </div>
        </GrupoCampo>
      )}

      {esPendiente && <ElegirImportancia valor={importancia} onChange={setImportancia} />}

      <button
        type="button"
        aria-expanded={conDetalles}
        onClick={() => {
          setConDetalles((v) => !v)
          // Lo que se abre queda por debajo del borde: se sube para que se note.
          if (!conDetalles) {
            requestAnimationFrame(() => detalles.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
          }
        }}
        className="-my-2 inline-flex h-11 items-center gap-1.5 self-start text-caption font-semibold text-content-muted hover:text-content"
      >
        <ChevronDown size={16} className={cx('transition-transform', conDetalles && 'rotate-180')} aria-hidden />
        {conDetalles ? 'Menos detalles' : 'Más detalles'}
      </button>

      {conDetalles && (
        <div ref={detalles} className="flex flex-col gap-4">
          {tipo === 'evento' && (
            <div className="grid grid-cols-[2fr_3fr] gap-2">
              <Field label="Tipo de evento">
                <Select value={tipoEvento} onChange={(e) => setTipoEvento(e.target.value as EventType)}>
                  {EVENT_TYPE_ORDER.map((t) => (
                    <option key={t} value={t}>
                      {EVENT_TYPE_META[t].label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Lugar">
                <TextInput
                  value={lugar}
                  onChange={(e) => setLugar(e.target.value)}
                  placeholder="Consultorio, casa de…"
                />
              </Field>
            </div>
          )}
          <Field label="Nota">
            <TextArea
              rows={2}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder={esColegio ? 'Temas, páginas, qué hay que llevar…' : 'Lo que haya que tener en cuenta…'}
            />
          </Field>
          {tipo === 'evento' && (
            <Pastilla activa={importante} className="self-start px-4" onClick={() => setImportante((v) => !v)}>
              <Bookmark size={15} className={cx('shrink-0', importante && 'fill-current')} aria-hidden />
              Marcar como importante
            </Pastilla>
          )}
        </div>
      )}
    </Sheet>
  )
}
