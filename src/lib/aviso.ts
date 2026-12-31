import { useSyncExternalStore } from 'react'

/** Lo justo para leer «Guardado en Pendientes» sin que estorbe. */
const DURA_MS = 3_000

export interface AvisoBreve {
  /** Cambia en cada aviso: dos guardados seguidos con el mismo texto son dos avisos. */
  id: number
  texto: string
}

let actual: AvisoBreve | null = null
let siguienteId = 1
let apagar: ReturnType<typeof setTimeout> | null = null
const oyentes = new Set<() => void>()

function poner(aviso: AvisoBreve | null) {
  actual = aviso
  oyentes.forEach((o) => o())
}

/**
 * Confirma algo que acaba de pasar, en una línea que se va sola. Es una función suelta y
 * no un contexto de React porque la hoja que guarda se desmonta en ese mismo momento: el
 * aviso tiene que sobrevivirle. Lo pinta `<Aviso />`, montado una sola vez.
 */
export function avisar(texto: string) {
  if (apagar) clearTimeout(apagar)
  poner({ id: siguienteId++, texto })
  apagar = setTimeout(() => poner(null), DURA_MS)
}

export function useAviso(): AvisoBreve | null {
  return useSyncExternalStore(
    (oyente) => {
      oyentes.add(oyente)
      return () => oyentes.delete(oyente)
    },
    () => actual,
  )
}
