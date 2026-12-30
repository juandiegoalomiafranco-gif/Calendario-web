import { useState, type ReactNode } from 'react'
import { Flame, Footprints, MoveUp, Timer, type LucideIcon } from 'lucide-react'
import { formatShort, fromMinutes, hora12, WEEKDAY_INITIAL, weekdayIndex } from '../../lib/dates'
import { CurvaTactil, type PuntoCurva } from '../charts/CurvaTactil'
import { WeeklyBars } from '../charts/WeeklyBars'
import { Card, CardHeader } from '../ui/Card'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Dial } from './Dial'
import { EntrenoCard } from './EntrenoCard'
import { SignosCard } from './SignosCard'
import { SuenoCard } from './SuenoCard'
import { consejo, horas, nivelEnergia, nivelPreparacion, nivelSueno, numero, reloj } from './formato'
import type { DatosSalud, DiaValor, PuntoDia } from './tipos'

type Vista = 'hoy' | 'sueno' | 'entreno' | 'tendencias'

const VISTAS: { value: Vista; label: string }[] = [
  { value: 'hoy', label: 'Hoy' },
  { value: 'sueno', label: 'Sueño' },
  { value: 'entreno', label: 'Entreno' },
  { value: 'tendencias', label: 'Tendencias' },
]

const porDia = (serie: DiaValor[]): PuntoCurva[] =>
  serie.map((d) => ({ label: formatShort(d.fecha), value: d.valor }))

const porHora = (serie: PuntoDia[]): PuntoCurva[] =>
  serie.map((p) => ({ label: hora12(fromMinutes(p.minuto)), value: p.valor }))

const hayCurva = (serie: { valor: number | null }[] | undefined) =>
  (serie?.filter((p) => p.valor != null).length ?? 0) >= 2

/** Cifra del día con su meta: la barra solo sale si hay meta contra qué medir. */
function Cifra({
  Icon,
  nombre,
  valor,
  unidad,
  meta,
  pie,
}: {
  Icon: LucideIcon
  nombre: string
  valor: number
  unidad?: string
  meta?: number
  pie?: string
}) {
  return (
    <Card className="flex flex-col">
      <p className="flex items-center gap-1.5 text-caption text-content-muted">
        <Icon size={15} aria-hidden />
        {nombre}
      </p>
      <p className="mt-1.5 text-title tabular text-content">
        {numero(valor)}
        {unidad && <span className="ml-1 text-caption font-normal tracking-normal text-content-muted">{unidad}</span>}
      </p>
      {meta ? (
        <>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div className="h-full rounded-full bg-brand-strong" style={{ width: `${Math.min(100, (valor / meta) * 100)}%` }} />
          </div>
          <p className="mt-1.5 text-caption tabular text-content-muted">
            {valor >= meta ? 'Meta cumplida' : `de ${numero(meta)}`}
          </p>
        </>
      ) : (
        pie && <p className="mt-1 text-caption text-content-muted">{pie}</p>
      )}
    </Card>
  )
}

function Vacio({ children }: { children: ReactNode }) {
  return (
    <Card className="py-10 text-center text-body text-content-muted">{children}</Card>
  )
}

/**
 * Salud completa. Primero el resumen que se entiende de un vistazo (tres diales y una
 * frase), y cada tema en su pestaña: en el celular, todo seguido eran seis pantallas de
 * scroll. No sabe de dónde salen los datos; ver `tipos.ts`.
 */
export function PanelSalud({ datos: d }: { datos: DatosSalud }) {
  const [vista, setVista] = useState<Vista>('hoy')
  const ultimo = d.entrenos.find((e) => e.fecha === d.fecha)
  const hoyEs = d.cargaSemana?.dias.findIndex((x) => x.fecha === d.fecha) ?? -1

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <SegmentedControl options={VISTAS} value={vista} onChange={setVista} ariaLabel="Qué ver" repartido />

      {vista === 'hoy' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
          <section aria-label="Resumen del día" className="rounded-3xl bg-hero-to p-5 text-hero-fg">
            {/* Los colores de los aros son los del tema oscuro: esta tarjeta es oscura en los dos. */}
            <div data-theme="dark" className="flex items-end justify-between gap-1">
              <Dial
                nombre="Sueño"
                valor={d.sueno?.puntaje}
                nivel={d.sueno?.puntaje != null ? nivelSueno(d.sueno.puntaje) : undefined}
                color="rgb(var(--cat-violet))"
              />
              <Dial
                grande
                nombre="Preparación"
                valor={d.preparacion}
                nivel={d.preparacion != null ? nivelPreparacion(d.preparacion) : undefined}
                color="rgb(var(--brand))"
              />
              <Dial
                nombre="Energía"
                valor={d.energia}
                nivel={d.energia != null ? nivelEnergia(d.energia) : undefined}
                color="rgb(var(--cat-blue))"
              />
            </div>
            {d.preparacion != null && (
              <p className="mt-5 border-t border-hero-fg/10 pt-4 text-body">{consejo(d.preparacion)}</p>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3">
            {d.pasos && <Cifra Icon={Footprints} nombre="Pasos" valor={d.pasos.valor} meta={d.pasos.meta} />}
            {d.calorias && (
              <Cifra
                Icon={Flame}
                nombre="Calorías activas"
                valor={d.calorias.activas}
                unidad="kcal"
                pie={d.calorias.total ? `${numero(d.calorias.total)} en total` : undefined}
              />
            )}
            {d.intensidad && (
              <Cifra Icon={Timer} nombre="Intensidad, semana" valor={d.intensidad.valor} unidad="min" meta={d.intensidad.meta} />
            )}
            {d.pisos && <Cifra Icon={MoveUp} nombre="Pisos" valor={d.pisos.valor} meta={d.pisos.meta} />}
          </div>

          {ultimo && <EntrenoCard entreno={ultimo} />}
          <SignosCard signos={d.signos} />

          {hayCurva(d.curvaEnergia) && (
            <Card>
              <CardHeader title="Energía del día" />
              <CurvaTactil
                titulo="Energía a lo largo del día"
                puntos={porHora(d.curvaEnergia!)}
                escala={[0, 100]}
                unidad="de 100"
                color="rgb(var(--cat-blue))"
              />
            </Card>
          )}
          {hayCurva(d.curvaEstres) && (
            <Card>
              <CardHeader title="Estrés" />
              <CurvaTactil
                titulo="Estrés a lo largo del día"
                puntos={porHora(d.curvaEstres!)}
                escala={[0, 100]}
                unidad="de 100"
                color="rgb(var(--cat-orange))"
              />
            </Card>
          )}
        </div>
      )}

      {vista === 'sueno' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
          {d.sueno ? (
            <SuenoCard sueno={d.sueno} />
          ) : (
            <Vacio>No hay sueño registrado de anoche.</Vacio>
          )}
          {d.historia.sueno.length > 0 && (
            <Card>
              <CardHeader title="Últimas 7 noches" />
              <WeeklyBars
                colorClass="bg-sueno-ligero"
                bars={d.historia.sueno.slice(-7).map((n) => ({
                  label: WEEKDAY_INITIAL[weekdayIndex(n.fecha)],
                  value: n.valor ?? 0,
                  display: n.valor ? `${Math.floor(n.valor / 60)}:${String(n.valor % 60).padStart(2, '0')}` : undefined,
                }))}
                objetivo={{ min: 480, max: 600, nombre: 'Recomendado a tu edad: 8 a 10 h' }}
              />
            </Card>
          )}
          <SignosCard signos={d.signos} />
        </div>
      )}

      {vista === 'entreno' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
          {d.cargaSemana && (
            <Card>
              <CardHeader
                title="Carga de la semana"
                action={
                  <span className="text-section tabular text-content">
                    {numero(d.cargaSemana.dias.reduce((s, x) => s + (x.valor ?? 0), 0))}
                  </span>
                }
              />
              <WeeklyBars
                destacada={hoyEs}
                colorClass="bg-cat-orange"
                bars={d.cargaSemana.dias.map((x) => ({
                  label: WEEKDAY_INITIAL[weekdayIndex(x.fecha)],
                  value: x.valor ?? 0,
                }))}
              />
              {d.cargaSemana.optimo && (
                <p className="mt-3 text-caption tabular text-content-muted">
                  Tu rango ideal por semana: {numero(d.cargaSemana.optimo.min)} a {numero(d.cargaSemana.optimo.max)}
                </p>
              )}
            </Card>
          )}
          {d.entrenos.length === 0 && <Vacio>Aún no hay entrenos esta semana.</Vacio>}
          {d.entrenos.map((e, i) => (
            <EntrenoCard key={e.id} entreno={e} abierto={i === 0} />
          ))}
          {(d.vo2max != null || d.predicciones?.length) && (
            <Card>
              <CardHeader title="Tu forma" />
              {d.vo2max != null && (
                <p className="flex items-baseline justify-between gap-3 pb-3">
                  <span className="text-body text-content">VO₂ máx.</span>
                  <span className="text-title tabular text-content">{numero(d.vo2max)}</span>
                </p>
              )}
              {d.predicciones?.map((p) => (
                <p key={p.distancia} className="flex items-baseline justify-between gap-3 border-t border-line py-2.5 last:pb-0">
                  <span className="text-body text-content">{p.distancia}</span>
                  <span className="text-section tabular text-content">{reloj(p.segundos)}</span>
                </p>
              ))}
              {!!d.predicciones?.length && (
                <p className="mt-3 text-caption text-content-muted">Tiempos que calcula el reloj con tu forma de hoy.</p>
              )}
            </Card>
          )}
        </div>
      )}

      {vista === 'tendencias' && <Tendencias datos={d} />}
    </div>
  )
}

function Tendencias({ datos: d }: { datos: DatosSalud }) {
  const [dias, setDias] = useState<'7' | '30' | '90'>('30')
  const h = d.historia
  const normal = (id: 'vfc' | 'reposo') => {
    const n = d.signos.find((s) => s.id === id)?.normal
    return n && { ...n, nombre: 'Lo tuyo' }
  }
  const graficas = [
    { titulo: 'Preparación', serie: h.preparacion, color: 'rgb(var(--accent))', unidad: 'de 100' },
    { titulo: 'Horas de sueño', serie: h.sueno, color: 'rgb(var(--sueno-ligero))', formato: horas },
    { titulo: 'Variabilidad (VFC)', serie: h.vfc, color: 'rgb(var(--cat-teal))', unidad: 'ms', banda: normal('vfc') },
    { titulo: 'Pulso en reposo', serie: h.reposo, color: 'rgb(var(--cat-rose))', unidad: 'ppm', banda: normal('reposo') },
    { titulo: 'VO₂ máx.', serie: h.vo2max, color: 'rgb(var(--cat-blue))', decimales: 1 },
  ]
    .map((g) => ({ ...g, serie: g.serie.slice(-Number(dias)) }))
    .filter((g) => hayCurva(g.serie))

  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        options={[
          { value: '7', label: '7 días' },
          { value: '30', label: '30 días' },
          { value: '90', label: '3 meses' },
        ]}
        value={dias}
        onChange={setDias}
        ariaLabel="Periodo"
        variant="pill"
      />
      {graficas.length === 0 && <Vacio>Todavía no hay suficientes días para ver una tendencia.</Vacio>}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
        {graficas.map((g) => (
          <Card key={g.titulo}>
            <CardHeader title={g.titulo} />
            <CurvaTactil
              titulo={g.titulo}
              puntos={porDia(g.serie)}
              color={g.color}
              unidad={g.unidad}
              banda={g.banda}
              formato={g.formato}
              decimales={g.decimales}
            />
          </Card>
        ))}
      </div>
    </div>
  )
}
