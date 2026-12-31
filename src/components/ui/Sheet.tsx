import { useEffect, useRef, type FocusEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cx } from '../../lib/cx'
import { useZonaVisible } from '../../hooks/useKeyboardInset'
import { SCROLL_AREA_ID } from '../ScrollToTop'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Texto pequeño bajo el título (fecha, materia…). */
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
  /**
   * Hay algo escrito sin guardar: tocar fuera ya no cierra la hoja, porque se perdía
   * entero con un toque sin querer. Quedan la X y Escape.
   */
  protegida?: boolean
}

/** Lo que abre el teclado (o su selector nativo) y no puede quedar tapado. */
const CAMPOS = 'input, textarea, select, [contenteditable="true"]'

/** Sube o baja el contenido lo justo para que el campo enfocado se vea entero. */
function mostrarCampo(zona: HTMLElement | null) {
  const campo = document.activeElement
  if (!zona || !campo || !zona.contains(campo) || !campo.matches(CAMPOS)) return
  // Con su rótulo, que va en el <label> que lo envuelve.
  const c = (campo.closest('label') ?? campo).getBoundingClientRect()
  const z = zona.getBoundingClientRect()
  const aire = 12
  const sobra = c.bottom + aire - z.bottom
  const falta = c.top - aire - z.top
  // Se mueve solo esta caja: `scrollIntoView` arrastraría también la ventana de iOS.
  if (falta < 0) zona.scrollBy({ top: falta, behavior: 'smooth' })
  else if (sobra > 0) zona.scrollBy({ top: Math.min(sobra, falta), behavior: 'smooth' })
}

/**
 * Traga los toques un momento después de cerrar. «Guardar» cae justo encima del «+» de la
 * barra: con un doble toque, el segundo volvía a abrir la hoja de añadir.
 */
function tragarToques() {
  const parar = (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
  }
  window.addEventListener('click', parar, true)
  window.setTimeout(() => window.removeEventListener('click', parar, true), 350)
}

/**
 * Diálogo para crear y editar: hoja inferior en móvil, ventana centrada en escritorio.
 * Se cierra con Escape o tocando fuera.
 *
 * La hoja se apoya en el borde de lo que se VE (`useZonaVisible`), no en el borde de
 * la pantalla. Sin eso, en el celular el teclado se abre encima del pie y el botón de
 * guardar queda debajo, imposible de tocar.
 *
 * Son tres cajas: cabecera y pie quietos, y en medio el contenido, que es lo único que se
 * desplaza. Así el título y «Guardar» no se pueden ir de la pantalla.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
  protegida = false,
}: SheetProps) {
  const { teclado, arriba } = useZonaVisible()
  const zona = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    // Evita que el fondo se desplace mientras la hoja está abierta. El scroll vive en
    // el contenedor del armazón, no en `body`: bloquear `body` aquí no haría nada.
    const fondo = document.getElementById(SCROLL_AREA_ID)
    const previo = fondo?.style.overflow ?? ''
    if (fondo) fondo.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      if (fondo) fondo.style.overflow = previo
    }
  }, [open, onClose])

  // Aparte del de arriba, que se repite si cambia `onClose` y tragaría toques con la hoja abierta.
  useEffect(() => (open ? tragarToques : undefined), [open])

  // Al subir el teclado la hoja se encoge, y el campo que se tocó puede quedar fuera.
  useEffect(() => {
    if (open && teclado) mostrarCampo(zona.current)
  }, [open, teclado, arriba])

  if (!open) return null

  // Con el teclado ya arriba, pasar de un campo a otro no cambia la zona visible: esto lo
  // cubre. La espera es por iOS, que primero hace su propio desplazamiento.
  function alEnfocar(e: FocusEvent) {
    if (e.target.matches(CAMPOS)) window.setTimeout(() => mostrarCampo(zona.current), 300)
  }

  function tocarFuera() {
    // Con el teclado arriba, tocar fuera es el gesto de siempre para bajarlo: antes
    // cerraba la hoja y se llevaba lo escrito.
    if (teclado) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      return
    }
    if (!protegida) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      // Sin teclado, hasta el borde real de la pantalla: el mismo fallo de iOS que corrige
      // el armazón dejaba una banda vacía debajo de la hoja (ver huecoInferiorIOS.ts).
      // Con teclado, el relleno deja libre solo lo que se ve. Arriba cuenta además la zona
      // segura: la hoja llegaba al borde de la pantalla y su cabecera, con la X, quedaba
      // debajo de la hora y la batería.
      style={
        teclado
          ? {
              paddingTop: `calc(${arriba}px + env(safe-area-inset-top) + 0.5rem)`,
              paddingBottom: teclado - arriba,
            }
          : { bottom: 'calc(-1 * var(--hueco-ios-abajo, 0px))' }
      }
    >
      <button
        type="button"
        aria-label="Cerrar"
        tabIndex={-1}
        onClick={tocarFuera}
        // `touch-none`: con el teclado arriba, arrastrar aquí movía la app entera en iOS.
        className="absolute inset-0 touch-none bg-content/25 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        // Con el teclado arriba, el hueco disponible ya es el del padre: `100%` lo
        // aprovecha entero en vez de medirse contra la pantalla completa.
        style={teclado ? { maxHeight: '100%' } : undefined}
        className={cx(
          'sheet-panel relative flex w-full flex-col overflow-hidden border border-line bg-surface shadow-lg',
          'rounded-t-4xl sm:max-w-lg sm:rounded-3xl',
          className,
        )}
      >
        <div className="flex shrink-0 touch-none items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-content">{title}</h2>
            {subtitle && <p className="truncate text-sm text-content-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            // 44 px de zona táctil sin que la cabecera crezca: el margen negativo los descuenta.
            className="-my-2 -mr-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-content-muted transition-colors hover:bg-surface-2 hover:text-content"
          >
            <X size={19} aria-hidden />
          </button>
        </div>

        <div
          ref={zona}
          onFocus={alEnfocar}
          className="scroll-slim min-h-0 flex-auto overflow-y-auto overscroll-contain"
        >
          <div
            className={cx(
              'flex flex-col gap-4 px-5 py-5',
              // Sin pie, es el contenido el que no debe quedar bajo el indicador de inicio.
              !footer && 'pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5',
            )}
          >
            {children}
          </div>
        </div>

        {footer && (
          // La zona segura va AQUÍ y no en el contenedor con scroll, o el botón caería
          // sobre el indicador de inicio. Con el teclado arriba ese indicador no está a la
          // vista: el pie se queda en lo justo y deja más sitio al formulario.
          <div
            className={cx(
              'shrink-0 touch-none border-t border-line bg-surface px-5',
              teclado ? 'py-2.5' : 'pt-4 pb-[max(1rem,calc(0.5rem+env(safe-area-inset-bottom)))] sm:pb-4',
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
