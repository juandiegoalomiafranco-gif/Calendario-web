import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { leerGrafo, leerNota, type NotaMemoria } from '../lib/memoria'
import { supabase } from '../lib/supabase'

/**
 * La memoria en vivo mientras la app está abierta: se queda en la RAM (ver `memoria.ts`)
 * para que ir y volver a la pantalla no la pida otra vez.
 */
interface Estado {
  notas: NotaMemoria[] | null
  cargando: boolean
  error: string | null
}

let estado: Estado = { notas: null, cargando: false, error: null }
const textos = new Map<string, string>()
const oyentes = new Set<() => void>()
/** Cambia al cerrar sesión: lo que llegue de una petición de antes se tira. */
let turno = 0

function poner(cambio: Partial<Estado>) {
  estado = { ...estado, ...cambio }
  oyentes.forEach((o) => o())
}

function suscribir(o: () => void) {
  oyentes.add(o)
  return () => {
    oyentes.delete(o)
  }
}

async function cargar() {
  if (estado.cargando) return
  const mio = turno
  poner({ cargando: true, error: null })
  try {
    const notas = await leerGrafo()
    if (mio === turno) poner({ notas, cargando: false })
  } catch (e) {
    if (mio === turno) poner({ cargando: false, error: (e as Error).message })
  }
}

supabase.auth.onAuthStateChange((evento) => {
  if (evento !== 'SIGNED_OUT') return
  turno++
  textos.clear()
  poner({ notas: null, cargando: false, error: null })
})

export function useMemoria() {
  const actual = useSyncExternalStore(suscribir, () => estado, () => estado)
  // Al entrar se refresca siempre: la memoria la escriben otros (Obsidian, Claude). Si ya
  // había algo, se sigue viendo mientras tanto.
  useEffect(() => void cargar(), [])
  return { ...actual, recargar: useCallback(() => void cargar(), []) }
}

/** El texto de una nota. La versión va en la clave: si la nota cambió, se pide de nuevo. */
export function useTextoNota(nota: NotaMemoria | undefined) {
  const clave = nota ? `${nota.id}@${nota.actualizado_en}` : null
  const [, repintar] = useState(0)
  const [error, setError] = useState<{ clave: string; texto: string } | null>(null)

  useEffect(() => {
    if (!nota || !clave || textos.has(clave)) return
    const mio = turno
    leerNota(nota.id).then(
      (t) => {
        if (mio !== turno) return
        textos.set(clave, t ?? '')
        repintar((n) => n + 1)
      },
      (e: Error) => setError({ clave, texto: e.message }),
    )
  }, [nota, clave])

  return {
    texto: clave ? textos.get(clave) : undefined,
    error: error && error.clave === clave ? error.texto : null,
  }
}
