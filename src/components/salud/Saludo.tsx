import { hora12, formatFull } from '../../lib/dates'

/** Quién y qué día, arriba del todo. Las iniciales son las mismas de la barra del computador. */
export function Saludo({ fecha, actualizado }: { fecha: string; actualizado?: string }) {
  return (
    <header className="flex items-center gap-3">
      <span
        aria-hidden
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-body font-bold text-brand-on"
      >
        JD
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-title text-content">Hola, Juan Diego</h1>
        <p className="truncate text-caption text-content-muted first-letter:uppercase">
          {formatFull(fecha)}
          {actualizado ? ` · Reloj, ${hora12(actualizado)}` : ''}
        </p>
      </div>
    </header>
  )
}
