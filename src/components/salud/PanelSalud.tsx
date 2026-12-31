import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, TriangleAlert } from 'lucide-react'
import { SESSION_META } from '../../data/sessionMeta'
import { cx } from '../../lib/cx'
import { formatShort, fromMinutes, hora12, WEEKDAY_INITIAL, weekdayIndex } from '../../lib/dates'
import { CurvaTactil, type PuntoCurva } from '../charts/CurvaTactil'
import { WeeklyBars } from '../charts/WeeklyBars'
import { Card, CardHeader } from '../ui/Card'
import { SegmentedControl } from '../ui/SegmentedControl'
import { ActividadLista } from './ActividadLista'
import { Dial } from './Dial'
import { EntrenoCard } from './EntrenoCard'
import { MedidorEstres } from './MedidorEstres'
import { MetricaCard, MiniLinea } from './MetricaCard'
import { MovimientoCard } from './MovimientoCard'
import { NutricionCard } from './NutricionCard'
import { Radar } from './Radar'
import { SignosCard } from './SignosCard'
import { SuenoCard } from './SuenoCard'
import { consejo, horas, nivelEnergia, nivelEstres, nivelPreparacion, nivelSueno, numero, reloj, SIGNO_META } from './formato'
import type { DatosSalud, DiaValor, PuntoDia, Signo } from './tipos'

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

function Vacio({ children }: { children: ReactNode }) {
  return (
    <Card className="py-10 text-center text-body text-content-muted">{children}</Card>
  )
}

/** Lo que se salió de lo normal anoche, en una línea; el detalle está en Sueño. */
function Aviso({ signos, onVer }: { signos: Signo[]; onVer: () => void }) {
  const fuera = signos.filter((s) => s.valor != null && s.normal && (s.valor < s.normal.min || s.valor > s.normal.max))
  if (fuera.length === 0) return null
  const [s] = fuera
  return (
    <button
      type="button"
      onClick={onVer}
      className="flex w-full items-center gap-3 rounded-3xl bg-warn-soft px-4 py-3 text-left"
    >
      <TriangleAlert size={18} className="shrink-0 text-warn" aria-hidden />
      <span className="min-w-0 flex-1 text-body text-content">
        {fuera.length === 1
          ? `${SIGNO_META[s.id].nombre} por ${s.valor! < s.normal!.min ? 'debajo' : 'encima'} de lo tuyo`
          : `${fuera.length} signos fuera de lo tuyo anoche`}
      </span>
      <ChevronRight size={18} className="shrink-0 text-content-muted" aria-hidden />
    </button>
  )
}

/** Una medida de la semana en tarjeta pequeña; sin dato de hoy no se pinta. */
function SignoSemana({ id, serie, color, signos }: { id: 'vfc' | 'reposo'; serie: DiaValor[]; color: string; signos: Signo[] }) {
  const s = signos.find((x) => x.id === id)
  if (s?.valor == null) return null
  const m = SIGNO_META[id]
  const fuera = s.normal && (s.valor < s.normal.min ? 'Por debajo de lo tuyo' : s.valor > s.normal.max ? 'Por encima de lo tuyo' : null)
  return (
    <MetricaCard nombre={m.nombre} valor={numero(s.valor)} unidad={m.unidad} pie={fuera ?? (s.normal ? 'Normal en ti' : undefined)} aviso={!!fuera}>
      <MiniLinea valores={serie.slice(-7).map((d) => d.valor)} color={color} />
    </MetricaCard>
  )
}

function PesoSemana({ serie }: { serie: DiaValor[] | undefined }) {
  const con = serie?.filter((d) => d.valor != null) ?? []
  if (con.length === 0) return null
  const ultimo = con[con.length - 1]
  const mes = serie!.slice(-30)
  const primero = mes.find((d) => d.valor != null) ?? ultimo
  const cambio = ultimo.valor! - primero.valor!
  return (
    <MetricaCard
      nombre="Peso"
      valor={numero(ultimo.valor!, 1)}
      unidad="kg"
      pie={primero === ultimo ? formatShort(ultimo.fecha) : `${cambio > 0 ? '+' : ''}${numero(cambio, 1)} kg en 30 días`}
    >
      <MiniLinea valores={mes.map((d) => d.valor)} color="rgb(var(--cat-violet))" />
    </MetricaCard>
  )
}

/**
 * Salud completa. Primero el resumen que se entiende de un vistazo (tres diales y una
 * frase), y cada tema en su pestaña: en el celular, todo seguido eran seis pantallas de
 * scroll. No sabe de dónde salen los datos; ver `tipos.ts`.
 */
export function PanelSalud({ datos: d }: { datos: DatosSalud }) {
  const [vista, setVista] = useState<Vista>('hoy')
  const [factores, setFactores] = useState(false)
  const hoyEs = d.cargaSemana?.dias.findIndex((x) => x.fecha === d.fecha) ?? -1

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <SegmentedControl options={VISTAS} value={vista} onChange={setVista} ariaLabel="Qué ver" repartido />

      {vista === 'hoy' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
          <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
            <section aria-label="Resumen del día" className="rounded-3xl border border-line bg-hero-to p-5 text-hero-fg shadow-card">
              <div className="flex items-end justify-between gap-1">
                <Dial
                  nombre="Sueño"
                  valor={d.sueno?.puntaje}
                  nivel={d.sueno?.puntaje != null ? nivelSueno(d.sueno.puntaje) : undefined}
                  color="rgb(var(--sueno-ligero))"
                />
                <Dial
                  grande
                  nombre="Preparación"
                  valor={d.preparacion}
                  nivel={d.preparacion != null ? nivelPreparacion(d.preparacion) : undefined}
                  color="rgb(var(--brand-trazo))"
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
              {(d.factores?.length ?? 0) >= 4 && (
                <>
                  {factores && (
                    <div className="mt-3">
                      <Radar factores={d.factores!} />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setFactores((v) => !v)}
                    aria-expanded={factores}
                    className="-mb-2 mt-1 flex items-center gap-1.5 py-2 text-caption font-semibold text-hero-fg/65 hover:text-hero-fg"
                  >
                    {factores ? 'Ocultar el porqué' : 'Por qué ese puntaje'}
                    <ChevronDown size={15} className={cx('transition-transform', factores && 'rotate-180')} aria-hidden />
                  </button>
                </>
              )}
            </section>
            <Aviso signos={d.signos} onVer={() => setVista('sueno')} />
            <MovimientoCard datos={d} />
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
            <div className="grid grid-cols-2 gap-3">
              <SignoSemana id="reposo" serie={d.historia.reposo} color="rgb(var(--cat-rose))" signos={d.signos} />
              <SignoSemana id="vfc" serie={d.historia.vfc} color="rgb(var(--cat-teal))" signos={d.signos} />
              {d.estres != null && (
                <MetricaCard nombre="Estrés" pie={nivelEstres(d.estres)}>
                  <MedidorEstres valor={d.estres} />
                </MetricaCard>
              )}
              <PesoSemana serie={d.historia.peso} />
            </div>
            <ActividadLista entrenos={d.entrenos} onVer={() => setVista('entreno')} />
            {d.nutricion && <NutricionCard nutricion={d.nutricion} />}
          </div>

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
              <CardHeader title="Estrés del día" />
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

      {vista === 'entreno' && <Entrenos datos={d} hoyEs={hoyEs} />}

      {vista === 'tendencias' && <Tendencias datos={d} />}
    </div>
  )
}

function Entrenos({ datos: d, hoyEs }: { datos: DatosSalud; hoyEs: number }) {
  const [tipo, setTipo] = useState<string>('todo')
  // Se agrupa por nombre: los rodajes de distinto tipo comparten icono y color, pero no chip.
  const tipos = [...new Set(d.entrenos.map((e) => e.tipo))]
  const visibles = d.entrenos.filter((e) => tipo === 'todo' || e.tipo === tipo)
  const km = d.distanciaSemana?.dias.reduce((s, x) => s + (x.valor ?? 0), 0) ?? 0
  const metaKm = d.distanciaSemana?.meta

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        {d.distanciaSemana && (
          <Card padding="lg">
            <p className="text-caption text-content-muted">Distancia esta semana</p>
            <p className="mt-1 flex items-baseline gap-2 tabular">
              <span className="text-[44px] font-semibold leading-none tracking-tight text-content">{numero(km, 1)}</span>
              <span className="text-body text-content-muted">{metaKm ? `/ ${numero(metaKm)} km` : 'km'}</span>
            </p>
            <div className="mt-4">
              <WeeklyBars
                destacada={hoyEs}
                colorClass="bg-brand-strong"
                vacio="Todavía no has corrido esta semana."
                bars={d.distanciaSemana.dias.map((x) => ({
                  label: WEEKDAY_INITIAL[weekdayIndex(x.fecha)],
                  value: x.valor ?? 0,
                  display: numero(x.valor ?? 0, 1),
                }))}
              />
            </div>
          </Card>
        )}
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
        {(d.vo2max != null || !!d.predicciones?.length) && (
          <Card>
            <CardHeader title="Tu forma" />
            <div className="grid grid-cols-2 gap-3">
              {d.vo2max != null && <Forma nombre="VO₂ máx." valor={numero(d.vo2max)} />}
              {d.predicciones?.map((p) => <Forma key={p.distancia} nombre={p.distancia} valor={reloj(p.segundos)} />)}
            </div>
            {!!d.predicciones?.length && (
              <p className="mt-3 text-caption text-content-muted">Los tiempos los calcula el reloj con tu forma de hoy.</p>
            )}
          </Card>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        {tipos.length > 1 && (
          <SegmentedControl
            options={[{ value: 'todo', label: 'Todo' }, ...tipos.map((t) => ({ value: t as string, label: SESSION_META[t].label }))]}
            value={tipo}
            onChange={setTipo}
            ariaLabel="Tipo de entreno"
            variant="pill"
          />
        )}
        {visibles.length === 0 && <Vacio>Aún no hay entrenos esta semana.</Vacio>}
        {visibles.map((e, i) => (
          <EntrenoCard key={e.id} entreno={e} abierto={i === 0} />
        ))}
      </div>
    </div>
  )
}

function Forma({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-3.5 py-3">
      <p className="text-caption text-content-muted">{nombre}</p>
      <p className="mt-0.5 text-title tabular text-content">{valor}</p>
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
    { titulo: 'Preparación', serie: h.preparacion, color: 'rgb(var(--brand-trazo))', unidad: 'de 100' },
    { titulo: 'Horas de sueño', serie: h.sueno, color: 'rgb(var(--sueno-ligero))', formato: horas },
    { titulo: 'Variabilidad (VFC)', serie: h.vfc, color: 'rgb(var(--cat-teal))', unidad: 'ms', banda: normal('vfc') },
    { titulo: 'Pulso en reposo', serie: h.reposo, color: 'rgb(var(--cat-rose))', unidad: 'ppm', banda: normal('reposo') },
    { titulo: 'VO₂ máx.', serie: h.vo2max, color: 'rgb(var(--cat-blue))', decimales: 1 },
    { titulo: 'Peso', serie: h.peso ?? [], color: 'rgb(var(--cat-violet))', unidad: 'kg', decimales: 1, unir: true },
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
              unir={g.unir}
            />
          </Card>
        ))}
      </div>
    </div>
  )
}
