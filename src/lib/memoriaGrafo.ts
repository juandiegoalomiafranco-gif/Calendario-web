import { areaDe, SIN_AREA, type NotaMemoria } from './memoria'

/**
 * De las notas al grafo. Tres clases de nodo, como en Obsidian:
 *  - `nota`: un documento de la memoria.
 *  - `etiqueta`: une a las notas que la comparten.
 *  - `ausente`: alguien la enlaza pero todavía no está en la memoria.
 */
export interface NodoGrafo {
  id: string
  clase: 'nota' | 'etiqueta' | 'ausente'
  titulo: string
  area: string
  /** Cuántas conexiones tiene: manda en el tamaño. */
  grado: number
  nota?: NotaMemoria
}

export interface AristaGrafo {
  origen: string
  destino: string
  clase: 'enlace' | 'etiqueta'
}

export interface Grafo {
  nodos: NodoGrafo[]
  aristas: AristaGrafo[]
  /** id → ids con los que se conecta, en cualquier dirección. */
  vecinos: Map<string, Set<string>>
}

/** Para comparar texto sin tildes ni mayúsculas. */
export function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** «Carpeta/Nota.md#Sección|alias» → «nota»: Obsidian escribe el enlace de todas esas formas. */
export function claveEnlace(enlace: string): string {
  const sinAlias = enlace.split('|')[0].split('#')[0]
  return normalizar((sinAlias.split('/').pop() ?? '').replace(/\.md$/i, ''))
}

/** Título o nombre de archivo → id de la nota. */
export function indiceDeNotas(notas: NotaMemoria[]): Map<string, string> {
  const indice = new Map<string, string>()
  // Primero el nombre del archivo y después el título, que es el que manda si chocan.
  for (const n of notas) if (n.ruta) indice.set(claveEnlace(n.ruta), n.id)
  for (const n of notas) indice.set(claveEnlace(n.titulo), n.id)
  return indice
}

export const idAusente = (clave: string) => `ausente:${clave}`
export const idEtiqueta = (etiqueta: string) => `etiqueta:${normalizar(etiqueta)}`

export function construirGrafo(notas: NotaMemoria[]): Grafo {
  const indice = indiceDeNotas(notas)
  const nodos = new Map<string, NodoGrafo>()
  const aristas = new Map<string, AristaGrafo>()
  const vecinos = new Map<string, Set<string>>()

  function unir(origen: string, destino: string, clase: AristaGrafo['clase']) {
    if (origen === destino) return
    // Si A enlaza a B y B a A es una sola línea.
    const clave = origen < destino ? `${origen}→${destino}` : `${destino}→${origen}`
    if (aristas.has(clave)) return
    aristas.set(clave, { origen, destino, clase })
    for (const [a, b] of [[origen, destino], [destino, origen]]) {
      const s = vecinos.get(a) ?? new Set<string>()
      s.add(b)
      vecinos.set(a, s)
    }
  }

  for (const n of notas) {
    nodos.set(n.id, { id: n.id, clase: 'nota', titulo: n.titulo, area: areaDe(n), grado: 0, nota: n })
  }
  for (const n of notas) {
    for (const enlace of n.enlaces) {
      const clave = claveEnlace(enlace)
      if (!clave) continue // «[[#Sección]]» apunta a la propia nota
      const destino = indice.get(clave) ?? idAusente(clave)
      if (!nodos.has(destino)) {
        const titulo = enlace.split('|')[0].split('#')[0].split('/').pop()?.replace(/\.md$/i, '').trim()
        nodos.set(destino, { id: destino, clase: 'ausente', titulo: titulo || enlace, area: SIN_AREA, grado: 0 })
      }
      unir(n.id, destino, 'enlace')
    }
    for (const etiqueta of n.etiquetas) {
      const id = idEtiqueta(etiqueta)
      if (!nodos.has(id)) {
        nodos.set(id, { id, clase: 'etiqueta', titulo: etiqueta, area: SIN_AREA, grado: 0 })
      }
      unir(n.id, id, 'etiqueta')
    }
  }
  for (const n of nodos.values()) n.grado = vecinos.get(n.id)?.size ?? 0

  return { nodos: [...nodos.values()], aristas: [...aristas.values()], vecinos }
}

export interface FiltroGrafo {
  areasOcultas: ReadonlySet<string>
  /** `null` = todos los tipos. */
  tipo: string | null
  etiquetas: boolean
  ausentes: boolean
  historicas: boolean
}

/**
 * Se filtran las NOTAS y se rehace el grafo: así las etiquetas y las ausentes que se
 * quedarían colgando de una nota oculta desaparecen solas.
 */
export function filtrarNotas(notas: NotaMemoria[], f: FiltroGrafo): NotaMemoria[] {
  return notas.filter(
    (n) =>
      !f.areasOcultas.has(areaDe(n)) &&
      (f.tipo === null || n.tipo === f.tipo) &&
      (f.historicas || n.estado !== 'historico'),
  )
}

/** Deja solo los nodos indicados y las líneas entre ellos. */
export function recortar(g: Grafo, deja: (n: NodoGrafo) => boolean): Grafo {
  const nodos = g.nodos.filter(deja)
  const ids = new Set(nodos.map((n) => n.id))
  const aristas = g.aristas.filter((a) => ids.has(a.origen) && ids.has(a.destino))
  return { nodos, aristas, vecinos: g.vecinos }
}

/** Los nodos a `pasos` conexiones o menos de uno. */
export function alrededor(g: Grafo, centro: string, pasos: number): Set<string> {
  const vistos = new Set([centro])
  let borde = [centro]
  for (let i = 0; i < pasos; i++) {
    const siguiente: string[] = []
    for (const id of borde) {
      for (const v of g.vecinos.get(id) ?? []) {
        if (!vistos.has(v)) {
          vistos.add(v)
          siguiente.push(v)
        }
      }
    }
    borde = siguiente
  }
  return vistos
}
