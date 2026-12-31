import { useEffect, useState } from 'react'

/** Lo que tapa el teclado y cuánto ha desplazado iOS la ventana, en píxeles. */
export interface ZonaVisible {
  /** Alto que tapa el teclado; 0 si está cerrado. */
  teclado: number
  /** Cuánto de la pantalla quedó escondido por ARRIBA al desplazarla iOS. */
  arriba: number
}

/**
 * Por debajo de 80 px es la barra del navegador escondiéndose al hacer scroll, no un
 * teclado. Si reaccionáramos a eso, la pantalla temblaría.
 */
const MINIMO_TECLADO = 80

function medirZona(): ZonaVisible {
  const vv = window.visualViewport
  if (!vv) return { teclado: 0, arriba: 0 }
  // Se compara el ALTO, sin restar `offsetTop`: al enfocar un campo de abajo, iOS desplaza
  // la ventana hasta el alto entero del teclado, y restándolo la cuenta daba 0 justo con
  // el teclado arriba (la barra reaparecía y el «Guardar» de las hojas se quedaba debajo).
  // `scale` descuenta la ampliación con dos dedos, que también encoge `height`.
  const tapado = window.innerHeight - vv.height * (vv.scale || 1)
  if (tapado <= MINIMO_TECLADO) return { teclado: 0, arriba: 0 }
  const teclado = Math.round(tapado)
  return { teclado, arriba: Math.min(teclado, Math.max(0, Math.round(vv.offsetTop))) }
}

/** Llama a `medir` ahora y cada vez que cambia lo que se ve de la pantalla. */
function alCambiarLaVista(medir: () => void) {
  const vv = window.visualViewport
  if (!vv) return
  medir()
  vv.addEventListener('resize', medir)
  vv.addEventListener('scroll', medir)
  return () => {
    vv.removeEventListener('resize', medir)
    vv.removeEventListener('scroll', medir)
  }
}

/**
 * Cuántos píxeles de la pantalla está tapando el teclado del celular.
 *
 * En iOS el teclado NO encoge el viewport de layout: `100dvh` y `position: fixed`
 * siguen midiendo la pantalla entera, así que todo lo que quede abajo —el pie con
 * «Guardar», la barra de navegación— se va detrás del teclado y no hay forma de
 * tocarlo. `visualViewport` sí sabe qué parte se ve de verdad, y la diferencia con
 * `innerHeight` es justo lo que hay que apartar.
 *
 * Devuelve 0 si el navegador no expone `visualViewport`: ahí todo se queda
 * exactamente como estaba.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0)
  useEffect(() => alCambiarLaVista(() => setInset(medirZona().teclado)), [])
  return inset
}

/**
 * Lo mismo, sabiendo además cuánto desplazó iOS la ventana. Lo necesita lo que tiene que
 * caber ENTERO en la parte visible, con su cabecera y su pie (ver `Sheet`).
 */
export function useZonaVisible(): ZonaVisible {
  const [zona, setZona] = useState<ZonaVisible>({ teclado: 0, arriba: 0 })
  useEffect(
    () =>
      alCambiarLaVista(() => {
        const nueva = medirZona()
        setZona((z) => (z.teclado === nueva.teclado && z.arriba === nueva.arriba ? z : nueva))
      }),
    [],
  )
  return zona
}
