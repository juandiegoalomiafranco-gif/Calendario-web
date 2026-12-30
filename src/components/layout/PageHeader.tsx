import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface PageHeaderProps {
  /** Línea pequeña sobre el título: texto o un enlace de vuelta. */
  eyebrow?: ReactNode
  title: string
  /**
   * Frase que explica la pantalla. Va pegada al título — también en móvil, donde
   * las acciones se colocan debajo y separarían el texto de su encabezado.
   */
  description?: ReactNode
  /**
   * El botón principal. En el celular va a la derecha del título y no debajo, para que no
   * gaste una fila él solo.
   */
  principal?: ReactNode
  /** Controles a la derecha: pestañas, buscador, botón de añadir. */
  actions?: ReactNode
  /** Contenido extra debajo de todo (chips, avisos). */
  children?: ReactNode
  className?: string
}

/** Cabecera de página: subtítulo pequeño encima, título grande y acciones al lado. */
export function PageHeader({
  eyebrow,
  title,
  description,
  principal,
  actions,
  children,
  className,
}: PageHeaderProps) {
  return (
    <header className={cx('flex flex-col gap-3', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="min-w-0">
          {eyebrow && (
            <div className="text-caption font-medium text-content-muted first-letter:uppercase lg:text-sm">
              {eyebrow}
            </div>
          )}
          <h1 className="text-title text-content lg:text-[32px] lg:leading-[38px]">
            {title}
          </h1>
          {description && (
            <p className="mt-1 max-w-2xl text-sm text-content-muted">{description}</p>
          )}
          </div>
          {principal && <div className="shrink-0 sm:hidden">{principal}</div>}
        </div>
        {(actions || principal) && (
          <div className={cx(
              'flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:shrink-0',
              !actions && 'hidden sm:flex',
            )}>
            {actions}
            {principal && <div className="hidden sm:block">{principal}</div>}
          </div>
        )}
      </div>
      {children}
    </header>
  )
}
