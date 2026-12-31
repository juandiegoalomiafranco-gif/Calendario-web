import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { SESSION_META } from '../../data/sessionMeta'
import { hora12, relativeDay } from '../../lib/dates'
import { cx } from '../../lib/cx'
import { horas, numero, reloj } from './formato'
import { RutaMapa } from './RutaMapa'
import type { Entreno } from './tipos'

/** De suave a máxima con un solo color cada vez más lleno: es una escala, no cinco cosas. */
const ZONAS = [
  { nombre: 'Muy suave', clase: 'opacity-25' },
  { nombre: 'Suave', clase: 'opacity-40' },
  { nombre: 'Media', clase: 'opacity-60' },
  { nombre: 'Fuerte', clase: 'opacity-80' },
  { nombre: 'Máxima', clase: '' },
]

function Zonas({ zonas }: { zonas: NonNullable<Entreno['zonas']> }) {
  const mayor = Math.max(...zonas, 1)
  return (
    <section>
      <h4 className="mb-2 text-caption font-semibold text-content">Zonas de pulso</h4>
      <ul className="flex flex-col gap-2">
        {/* De la más fuerte a la más suave, como en los relojes: arriba lo que más cuesta. */}
        {[4, 3, 2, 1, 0].map((i) => (
          <li key={i} className="grid grid-cols-[6.5rem_1fr_3.75rem] items-center gap-2 text-caption">
            <span className="truncate text-content-muted">
              <b className="font-semibold text-content">Z{i + 1}</b> {ZONAS[i].nombre}
            </span>
            <span className="h-3">
              {zonas[i] > 0 && (
                <span
                  className={cx('block h-full rounded-r bg-cat-orange', ZONAS[i].clase)}
                  style={{ width: `max(3px, ${(zonas[i] / mayor) * 100}%)` }}
                />
              )}
            </span>
            <span className="text-right tabular text-content">{horas(zonas[i])}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Parciales({ parciales }: { parciales: number[] }) {
  const rapido = Math.min(...parciales)
  const lento = Math.max(...parciales)
  // El más lento queda al 45 %: así se ven las diferencias sin que parezca que no corrió.
  const ancho = (p: number) => (lento === rapido ? 100 : 100 - ((p - rapido) / (lento - rapido)) * 55)
  return (
    <section>
      <h4 className="mb-2 text-caption font-semibold text-content">Ritmo por kilómetro</h4>
      <ul className="flex flex-col gap-1.5">
        {parciales.map((p, i) => (
          <li key={i} className="grid grid-cols-[1.25rem_1fr_2.75rem] items-center gap-2 text-caption tabular">
            <span className="text-content-muted">{i + 1}</span>
            <span className={cx('h-3 rounded-r bg-cat-blue', p !== rapido && 'opacity-50')} style={{ width: `${ancho(p)}%` }} />
            <span className={cx('text-right text-content', p === rapido && 'font-semibold')}>{reloj(p)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-caption text-content-muted">Barra más larga, más rápido.</p>
    </section>
  )
}

function Dato({ nombre, valor, unidad }: { nombre: string; valor: string; unidad?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-content-muted">{nombre}</dt>
      <dd className="whitespace-nowrap text-xl font-semibold tabular text-content">
        {valor}
        {unidad && <span className="ml-1 text-caption font-normal text-content-muted">{unidad}</span>}
      </dd>
    </div>
  )
}

/** Un entreno: las tres cifras que importan a la vista y el detalle al tocar. */
export function EntrenoCard({ entreno: e, abierto = false }: { entreno: Entreno; abierto?: boolean }) {
  const [ver, setVer] = useState(abierto)
  const meta = SESSION_META[e.tipo]

  const cifras = [
    e.km != null && { nombre: 'Distancia', valor: numero(e.km, 2), unidad: 'km' },
    { nombre: 'Tiempo', valor: e.minutos >= 60 ? reloj(e.minutos * 60) : numero(e.minutos), unidad: e.minutos >= 60 ? undefined : 'min' },
    e.ritmo != null && { nombre: 'Ritmo', valor: reloj(e.ritmo), unidad: '/km' },
    e.fcMedia != null && { nombre: 'Pulso medio', valor: numero(e.fcMedia), unidad: 'ppm' },
    e.calorias != null && { nombre: 'Calorías', valor: numero(e.calorias), unidad: 'kcal' },
  ].filter((c): c is { nombre: string; valor: string; unidad: string | undefined } => !!c)

  const extras = [
    ...cifras.slice(3),
    e.fcMax != null && { nombre: 'Pulso máximo', valor: numero(e.fcMax), unidad: 'ppm' },
    e.desnivel != null && { nombre: 'Desnivel', valor: numero(e.desnivel), unidad: 'm' },
    e.aerobico != null && { nombre: 'Aeróbico', valor: numero(e.aerobico, 1), unidad: '/5' },
    e.anaerobico != null && { nombre: 'Anaeróbico', valor: numero(e.anaerobico, 1), unidad: '/5' },
  ].filter((c): c is { nombre: string; valor: string; unidad: string | undefined } => !!c)

  const conRuta = (e.ruta?.length ?? 0) > 2
  const hayDetalle = extras.length > 0 || e.zonas || e.parciales

  return (
    <article className="rounded-3xl border border-line bg-surface p-4 shadow-sm">
      <header className="flex items-center gap-3">
        <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', meta.color.soft)}>
          <meta.Icon size={19} aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-section text-content">{e.titulo}</h3>
          <p className="text-caption text-content-muted first-letter:uppercase">
            {relativeDay(e.fecha)}
            {e.hora ? `, ${hora12(e.hora)}` : ''}
          </p>
        </div>
      </header>

      {conRuta && (
        <div className="mt-4">
          <RutaMapa ruta={e.ruta!} />
        </div>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {cifras.slice(0, 3).map((c) => (
          <Dato key={c.nombre} {...c} />
        ))}
      </dl>

      {ver && (
        <div className="mt-5 flex flex-col gap-5 border-t border-line pt-4">
          {extras.length > 0 && (
            <dl className="grid grid-cols-3 gap-x-3 gap-y-4">
              {extras.map((c) => (
                <Dato key={c.nombre} {...c} />
              ))}
            </dl>
          )}
          {e.zonas && <Zonas zonas={e.zonas} />}
          {e.parciales && e.parciales.length > 1 && <Parciales parciales={e.parciales} />}
        </div>
      )}

      {hayDetalle && (
        <button
          type="button"
          onClick={() => setVer((v) => !v)}
          aria-expanded={ver}
          className="-mb-2 mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-caption font-semibold text-content-muted hover:text-content"
        >
          {ver ? 'Ver menos' : 'Ver detalle'}
          <ChevronDown size={15} className={cx('transition-transform', ver && 'rotate-180')} aria-hidden />
        </button>
      )}
    </article>
  )
}
