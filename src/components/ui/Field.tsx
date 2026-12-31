import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cx } from '../../lib/cx'

const CONTROL =
  'w-full rounded-2xl border border-line bg-surface-2 px-3 py-2.5 text-content ' +
  'placeholder:text-content-subtle transition-colors focus:border-primary focus:bg-surface'

interface FieldProps {
  label: string
  hint?: ReactNode
  className?: string
  children: ReactNode
}

/** Etiqueta + control + pista: el envoltorio de todos los formularios. */
export function Field({ label, hint, className, children }: FieldProps) {
  return (
    <label
      className={cx('flex min-w-0 flex-col gap-1.5', className)}
      onClick={(e) => {
        // Un <label> le pasa el toque a su primer control. Si dentro hay una rejilla de
        // botones, tocar el rótulo o un hueco elegía la primera opción sin querer. Para eso
        // está `GrupoCampo`; esto protege los sitios que aún usan `Field`.
        const control = e.currentTarget.control
        if (control instanceof HTMLButtonElement && !control.contains(e.target as Node)) {
          e.preventDefault()
        }
      }}
    >
      <span className="text-xs font-semibold text-content-muted">{label}</span>
      {children}
      {hint && <span className="text-xs leading-snug text-content-subtle">{hint}</span>}
    </label>
  )
}

interface GrupoCampoProps {
  label: string
  /** Lo elegido, dicho completo a la derecha del rótulo («jueves, 31 de diciembre»). */
  valor?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Lo mismo que `Field` para un grupo de botones. No es un <label> a propósito: tocar su
 * rótulo no puede elegir nada.
 */
export function GrupoCampo({ label, valor, className, children }: GrupoCampoProps) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span id={id} className="shrink-0 text-xs font-semibold text-content-muted">
          {label}
        </span>
        {valor && <span className="truncate text-xs text-content-muted">{valor}</span>}
      </div>
      {children}
    </div>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(CONTROL, 'text-[15px]', className)} {...rest} />
}

export function NumberInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="number"
      inputMode="decimal"
      className={cx(CONTROL, 'tabular text-[15px] font-semibold', className)}
      {...rest}
    />
  )
}

export function DateInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="date" className={cx(CONTROL, 'text-[15px]', className)} {...rest} />
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(CONTROL, 'resize-y text-sm', className)} {...rest} />
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(CONTROL, 'text-[15px]', className)} {...rest} />
}
