import { Card, CardHeader } from '../ui/Card'
import { cx } from '../../lib/cx'
import { numero, SIGNO_META } from './formato'
import type { Signo } from './tipos'

/** Dónde cae el valor en la barra: lo normal ocupa la mitad del centro. */
function posicion(v: number, { min, max }: { min: number; max: number }) {
  const ancho = max - min || 1
  return Math.max(2, Math.min(98, 25 + ((v - min) / ancho) * 50))
}

function estado({ valor, normal }: Signo) {
  if (valor == null) return null
  if (!normal) return { texto: '', fuera: false }
  if (valor < normal.min) return { texto: 'Por debajo', fuera: true }
  if (valor > normal.max) return { texto: 'Por encima', fuera: true }
  return { texto: 'Normal', fuera: false }
}

/**
 * Signos de la noche contra lo normal EN ÉL. Un «52 ms» suelto no dice nada; un punto
 * dentro o fuera de su franja se entiende sin saber qué es la VFC.
 */
export function SignosCard({ signos }: { signos: Signo[] }) {
  if (signos.length === 0) return null
  const fuera = signos.filter((s) => estado(s)?.fuera).length

  return (
    <Card>
      <CardHeader
        title="Signos de anoche"
        action={
          <span className={cx('shrink-0 text-caption font-semibold', fuera ? 'text-warn' : 'text-ok')}>
            {fuera ? `${fuera} fuera de lo normal` : 'Todo normal'}
          </span>
        }
      />
      <ul className="flex flex-col divide-y divide-line">
        {signos.map((s) => {
          const m = SIGNO_META[s.id]
          const e = estado(s)
          const con = (v: number) => `${m.signo && v > 0 ? '+' : ''}${numero(v, m.decimales)}`
          return (
            <li key={s.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body text-content">{m.nombre}</span>
                <span className="shrink-0 tabular">
                  {s.valor == null ? (
                    <span className="text-caption text-content-muted">Sin dato</span>
                  ) : (
                    <>
                      <span className="text-section text-content">{con(s.valor)}</span>
                      <span className="ml-1 text-caption text-content-muted">{m.unidad}</span>
                    </>
                  )}
                </span>
              </div>
              {s.valor != null && s.normal && (
                <>
                  <div className="relative mt-2 h-1.5 rounded-full bg-surface-2" aria-hidden>
                    <span className="absolute inset-y-0 left-1/4 right-1/4 rounded-full bg-surface-3" />
                    <span
                      className={cx(
                        'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface',
                        e?.fuera ? 'bg-warn' : 'bg-ok',
                      )}
                      style={{ left: `${posicion(s.valor, s.normal)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 flex justify-between gap-3 text-caption text-content-muted">
                    <span className={cx(e?.fuera && 'font-semibold text-warn')}>{e?.texto}</span>
                    <span className="tabular">
                      Lo tuyo: {con(s.normal.min)} a {con(s.normal.max)}
                    </span>
                  </p>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
