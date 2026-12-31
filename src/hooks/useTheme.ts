import { useCallback, useSyncExternalStore } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'

// Debe coincidir con el script inline de index.html, que aplica el tema antes del
// primer pintado para evitar el destello al recargar.
const STORAGE_KEY = 'mivida:theme:v1'

/** Sin nada elegido se abre en claro: el blanco es el aspecto principal de la app. */
function readStorage(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'light'
  } catch {
    return 'light'
  }
}

const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

function resolve(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') return media?.matches ? 'dark' : 'light'
  return pref
}

// Store compartido a nivel de módulo, igual que el resto de hooks de la app.
let cache: ThemePreference = readStorage()
const listeners = new Set<() => void>()

function apply(pref: ThemePreference) {
  const resolved = resolve(pref)
  document.documentElement.setAttribute('data-theme', resolved)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'dark' ? '#0d0e11' : '#ffffff')
}

function emit() {
  listeners.forEach((l) => l())
}

// Si la preferencia es "sistema", seguimos los cambios del sistema operativo en vivo.
media?.addEventListener('change', () => {
  if (cache === 'system') {
    apply(cache)
    emit()
  }
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme() {
  const preference = useSyncExternalStore(
    subscribe,
    () => cache,
    () => 'light' as ThemePreference,
  )

  const setPreference = useCallback((next: ThemePreference) => {
    cache = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // modo privado o sin espacio: el tema sigue aplicándose en esta sesión
    }
    apply(next)
    emit()
  }, [])

  return { preference, resolved: resolve(preference), setPreference }
}
