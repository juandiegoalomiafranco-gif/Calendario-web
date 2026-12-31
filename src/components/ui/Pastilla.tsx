import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

const BASE =
  'relative inline-flex h-10 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap ' +
  'rounded-full border px-1.5 text-caption font-semibold transition-colors'

const TONO = {
  /** Grafito: lo principal de la hoja (el tipo). */
  primary: 'border-primary bg-primary text-primary-on',
  /** Lima: los valores que se eligen debajo (día, hora, duración…). */
  brand: 'border-brand bg-brand text-brand-on',
} as const

function clasePastilla(activa: boolean, tono: keyof typeof TONO = 'brand') {
  return cx(BASE, activa ? TONO[tono] : 'border-line bg-surface text-content hover:bg-surface-2')
}

interface PastillaProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  activa: boolean
  tono?: keyof typeof TONO
}

/** Botón redondo para elegir una opción entre varias. */
export function Pastilla({ activa, tono, className, ...rest }: PastillaProps) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      // Sin esto, en el iPhone tocar una opción le quita el foco al título: el teclado se
      // baja, la hoja salta y hay que volver a tocar el campo para seguir escribiendo.
      onMouseDown={(e) => e.preventDefault()}
      className={cx(clasePastilla(activa, tono), className)}
      {...rest}
    />
  )
}

interface PastillaSelectorProps {
  tipo: 'date' | 'time'
  valor: string
  onChange: (v: string) => void
  /** Lo que lee un lector de pantalla. */
  etiqueta: string
  activa: boolean
  children: ReactNode
}

/**
 * Pastilla que abre el selector de fecha u hora del sistema: es el campo de siempre,
 * invisible encima. No se deja a la vista porque en iOS un campo de fecha u hora vacío
 * sale en blanco, y parecía una caja rota.
 */
export function PastillaSelector({ tipo, valor, onChange, etiqueta, activa, children }: PastillaSelectorProps) {
  return (
    <span
      className={cx(
        clasePastilla(activa),
        // Los botones llegan a 44 px en el celular por index.css; esto no es un botón.
        '[@media(pointer:coarse)]:h-11',
        // Con el dedo no hace falta el aro: se quedaba puesto al cerrar el selector.
        '[@media(pointer:fine)]:focus-within:ring-2 [@media(pointer:fine)]:focus-within:ring-primary/40',
      )}
    >
      {children}
      <input
        type={tipo}
        value={valor}
        aria-label={etiqueta}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // En el computador un clic solo enfoca el campo y hay que pedir el calendario. En
          // el celular se abre solo; pedirlo otra vez podría cerrarlo.
          if (!window.matchMedia('(pointer: fine)').matches) return
          try {
            e.currentTarget.showPicker()
          } catch {
            // Navegador sin `showPicker`: queda el campo enfocado y se escribe.
          }
        }}
        className="absolute inset-0 h-full w-full min-w-0 cursor-pointer appearance-none opacity-0"
      />
    </span>
  )
}
