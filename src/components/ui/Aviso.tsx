import { useCallback } from 'react'
import { Check } from 'lucide-react'
import { useAviso } from '../../lib/aviso'

/**
 * El aviso breve de abajo («Guardado en Pendientes»). Flota justo encima de la barra del
 * celular, no captura toques ni toma el foco. La caja con `role="status"` está siempre
 * puesta: los lectores de pantalla solo anuncian lo que cambia dentro de una que ya existía.
 */
export function Aviso() {
  const aviso = useAviso()

  // Entra subiendo un poco. Con la API de animación y no con CSS para no depender de un
  // @keyframes global, y se salta si el celular pide menos movimiento.
  const entrar = useCallback((el: HTMLParagraphElement | null) => {
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.animate?.(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )
  }, [])

  return (
    <div
      role="status"
      // Mismo margen de abajo que la barra (BottomNav) más 5.75rem: sus 66 px, lo que
      // sobresale el «+» y un poco de aire. Si cambia el alto de la barra, cambia esto.
      className="pointer-events-none absolute inset-x-0 bottom-[calc(max(0.375rem,env(safe-area-inset-bottom)-0.625rem)+5.75rem)] z-40 flex justify-center px-4 lg:bottom-8"
    >
      {aviso && (
        <p
          key={aviso.id}
          ref={entrar}
          className="flex min-h-11 max-w-full items-center gap-2.5 rounded-3xl bg-primary py-2 pl-2.5 pr-4 text-caption font-semibold text-primary-on shadow-lg"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-brand-on">
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
          {aviso.texto}
        </p>
      )}
    </div>
  )
}
