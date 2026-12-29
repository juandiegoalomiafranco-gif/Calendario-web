import { supabase } from './supabase'

/** Una nota de la memoria, sin su texto (ese se pide al abrirla). */
export interface NotaMemoria {
  id: string
  titulo: string
  area: string | null
  tipo: string
  estado: string
  ruta: string | null
  etiquetas: string[]
  enlaces: string[]
  actualizado_en: string
}

/*
 * La memoria vive en un esquema privado de la base: la app no puede leer sus tablas.
 * Estas tres funciones son la única puerta, solo leen y solo le contestan al dueño (ver
 * la migración `memoria_lectura_desde_la_app`).
 *
 * A propósito NO se guarda nada en el dispositivo: son notas privadas y `localStorage`
 * las dejaría escritas en claro en cualquier computador donde se abra la app.
 */

async function llamar<T>(funcion: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(funcion, args)
  if (error) throw new Error(mensaje(error.code, error.message))
  return data as T
}

function mensaje(codigo: string | undefined, texto: string): string {
  if (codigo === '42501') return 'Esta cuenta no tiene permiso para ver la memoria.'
  if (codigo === 'PGRST202') return 'La lectura de la memoria todavía no está activada en la base de datos.'
  if (/fetch|network|load failed/i.test(texto)) return 'No hay conexión. La memoria solo se puede ver con internet.'
  return 'No se pudo leer la memoria.'
}

export const leerGrafo = () => llamar<NotaMemoria[]>('memoria_grafo')
export const leerNota = (id: string) => llamar<string | null>('memoria_nota', { p_id: id })
export const buscarEnTexto = (texto: string) => llamar<string[]>('memoria_buscar', { p_texto: texto })

// --- Áreas -------------------------------------------------------------------

export const AREAS = ['Colegio', 'Personal', 'Trabajo', 'Compartido'] as const
export const SIN_AREA = 'Sin área'

/** Variable de `tokens.css` con el color de cada área. */
export const COLOR_AREA: Record<string, string> = {
  Colegio: '--area-colegio',
  Personal: '--area-personal',
  Trabajo: '--area-trabajo',
  Compartido: '--area-compartido',
  [SIN_AREA]: '--cat-slate',
}

export const areaDe = (n: Pick<NotaMemoria, 'area'>): string =>
  n.area && COLOR_AREA[n.area] ? n.area : SIN_AREA

export const colorArea = (area: string): string => `rgb(var(${COLOR_AREA[area] ?? '--cat-slate'}))`

export const TIPO_NOTA: Record<string, string> = {
  nota: 'Nota',
  conversacion: 'Conversación',
  decision: 'Decisión',
  proyecto: 'Proyecto',
  persona: 'Persona',
  estudio: 'Estudio',
  contexto: 'Contexto',
  aprendizaje: 'Aprendizaje',
  idea: 'Idea',
  diario: 'Diario',
}
