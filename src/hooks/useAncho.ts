import { useCallback, useState } from 'react'

/**
 * Ancho real de un elemento, en píxeles.
 *
 * Las gráficas se dibujaban en un `viewBox` fijo que se encogía con la pantalla, y con él
 * la letra: en el celular las etiquetas quedaban a 9 px. Midiendo el hueco, el dibujo
 * ocupa el ancho que haya y las letras se quedan en su tamaño.
 */
export function useAncho<T extends HTMLElement>(inicial = 320) {
  const [ancho, setAncho] = useState(inicial)
  const [observador] = useState(() =>
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(([e]) => setAncho(Math.max(120, Math.round(e.contentRect.width)))),
  )
  const ref = useCallback(
    (el: T | null) => {
      observador?.disconnect()
      if (el) observador?.observe(el)
    },
    [observador],
  )
  return [ref, ancho] as const
}
