import { Fragment, type ReactNode } from 'react'
import { normalizar } from '../../lib/memoriaGrafo'

interface Props {
  titulo: string
  texto: string
  /** Al tocar un [[enlace]]. Devuelve `null` si esa nota no está en el grafo. */
  onEnlace: (enlace: string) => (() => void) | null
}

/**
 * El texto de una nota de Obsidian, pintado para leer. Cubre lo que se usa allí: títulos,
 * listas y casillas, citas y avisos, tablas, código, imágenes incrustadas (solo su
 * nombre) y los [[enlaces]], que saltan al nodo.
 *
 * Arma elementos de React y nunca HTML: la memoria guarda textos de muchos sitios y nada
 * de lo que traigan dentro puede ejecutarse aquí.
 */
export function NotaMarkdown({ titulo, texto, onEnlace }: Props) {
  const cuerpo = texto.replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---(\n|$)/, '').trimStart()
  // Muchas notas empiezan con su propio título, que ya está en la cabecera del panel.
  const primero = /^#\s+(.+)(\n|$)/.exec(cuerpo)
  const resto = primero && normalizar(primero[1]) === normalizar(titulo) ? cuerpo.slice(primero[0].length) : cuerpo
  return <div className="prose-nota prose-memoria text-body text-content">{bloques(resto.split('\n'), onEnlace)}</div>
}

type AlEnlace = Props['onEnlace']

const LISTA = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const TABLA_RAYA = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

function bloques(lineas: string[], ir: AlEnlace): ReactNode[] {
  const salida: ReactNode[] = []
  let i = 0
  const k = () => salida.length

  while (i < lineas.length) {
    const l = lineas[i]

    if (!l.trim()) {
      i++
      continue
    }

    const cerca = /^\s*(```|~~~)/.exec(l)
    if (cerca) {
      const codigo: string[] = []
      i++
      while (i < lineas.length && !lineas[i].trim().startsWith(cerca[1])) codigo.push(lineas[i++])
      i++
      salida.push(<pre key={k()}>{codigo.join('\n')}</pre>)
      continue
    }

    const titulo = /^(#{1,6})\s+(.*)$/.exec(l)
    if (titulo) {
      const T = titulo[1].length <= 2 ? 'h2' : 'h3'
      salida.push(<T key={k()}>{enLinea(titulo[2], ir)}</T>)
      i++
      continue
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) {
      salida.push(<hr key={k()} />)
      i++
      continue
    }

    if (/^\s*>/.test(l)) {
      const cita: string[] = []
      while (i < lineas.length && /^\s*>/.test(lineas[i])) cita.push(lineas[i++].replace(/^\s*>\s?/, ''))
      const aviso = /^\[!([\w-]+)\][+-]?\s*(.*)$/.exec(cita[0])
      salida.push(
        <blockquote key={k()}>
          {aviso && <p className="font-semibold">{enLinea(aviso[2] || aviso[1], ir)}</p>}
          {bloques(aviso ? cita.slice(1) : cita, ir)}
        </blockquote>,
      )
      continue
    }

    if (l.includes('|') && TABLA_RAYA.test(lineas[i + 1] ?? '') && lineas[i + 1].includes('|')) {
      const cabeza = celdas(l)
      const filas: string[][] = []
      i += 2
      while (i < lineas.length && lineas[i].includes('|') && lineas[i].trim()) filas.push(celdas(lineas[i++]))
      salida.push(
        <div key={k()} className="tabla scroll-slim">
          <table>
            <thead>
              <tr>{cabeza.map((c, n) => <th key={n}>{enLinea(c, ir)}</th>)}</tr>
            </thead>
            <tbody>
              {filas.map((f, n) => (
                <tr key={n}>{f.map((c, m) => <td key={m}>{enLinea(c, ir)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    if (LISTA.test(l)) {
      const items: string[] = []
      while (i < lineas.length && lineas[i].trim() && (LISTA.test(lineas[i]) || /^\s+/.test(lineas[i]))) {
        items.push(lineas[i++])
      }
      salida.push(<Fragment key={k()}>{lista(items, ir)}</Fragment>)
      continue
    }

    const parrafo: string[] = []
    while (
      i < lineas.length &&
      lineas[i].trim() &&
      (parrafo.length === 0 || !/^(#{1,6}\s|\s*>|\s*(```|~~~))/.test(lineas[i])) &&
      (parrafo.length === 0 || !LISTA.test(lineas[i]))
    ) {
      parrafo.push(lineas[i++])
    }
    salida.push(
      <p key={k()}>
        {parrafo.map((p, n) => (
          <Fragment key={n}>
            {n > 0 && <br />}
            {enLinea(p, ir)}
          </Fragment>
        ))}
      </p>,
    )
  }
  return salida
}

function celdas(l: string): string[] {
  // El «|» de un [[enlace|alias]] dentro de una tabla va escapado como «\|».
  return l
    .trim()
    .replace(/^\|/, '')
    .replace(/(^|[^\\])\|$/, '$1')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'))
}

function lista(lineas: string[], ir: AlEnlace): ReactNode {
  const base = LISTA.exec(lineas[0])?.[1].length ?? 0
  const items: { texto: string; hijos: string[] }[] = []
  for (const l of lineas) {
    const m = LISTA.exec(l)
    const ultimo = items[items.length - 1]
    if (m && (m[1].length <= base || !ultimo)) items.push({ texto: m[3], hijos: [] })
    else ultimo?.hijos.push(l)
  }
  const T = /^\s*\d/.test(lineas[0]) ? 'ol' : 'ul'
  return (
    <T>
      {items.map((it, n) => {
        const casilla = /^\[([ xX])\]\s+(.*)$/.exec(it.texto)
        const hecha = casilla && casilla[1] !== ' '
        return (
          <li key={n} className={casilla ? 'casilla' : undefined}>
            {casilla && <span aria-label={hecha ? 'Hecho' : 'Pendiente'}>{hecha ? '☑' : '☐'} </span>}
            {enLinea(casilla ? casilla[2] : it.texto, ir)}
            {it.hijos.length > 0 &&
              (LISTA.test(it.hijos[0]) ? lista(it.hijos, ir) : <> {enLinea(it.hijos.map((h) => h.trim()).join(' '), ir)}</>)}
          </li>
        )
      })}
    </T>
  )
}

const EN_LINEA =
  /(`[^`]+`)|(!?\[\[[^\]]+\]\])|(!?\[[^\]]*\]\([^)\s]+[^)]*\))|(\*\*(?=\S).+?\*\*)|(==(?=\S).+?==)|(~~(?=\S).+?~~)|((?<![\w*])\*(?=[^\s*]).+?\*(?![\w*]))|((?<!\w)_(?=\S)[^_]+_(?!\w))|(https?:\/\/[^\s<>)\]]+)/

function enLinea(t: string, ir: AlEnlace): ReactNode[] {
  const salida: ReactNode[] = []
  let resto = t
  while (resto) {
    const m = EN_LINEA.exec(resto)
    if (!m) {
      salida.push(resto)
      break
    }
    if (m.index > 0) salida.push(resto.slice(0, m.index))
    const x = m[0]
    const k = salida.length
    resto = resto.slice(m.index + x.length)

    if (m[1]) salida.push(<code key={k}>{x.slice(1, -1)}</code>)
    else if (m[2]) {
      const dentro = x.replace(/^!?\[\[|\]\]$/g, '')
      const [destino, alias] = dentro.split('|')
      const accion = x.startsWith('!') ? null : ir(destino)
      const rotulo = alias || destino.replace(/^#/, '')
      salida.push(
        accion ? (
          <button key={k} type="button" className="enlace" onClick={accion}>
            {rotulo}
          </button>
        ) : (
          <span key={k} className="enlace-ausente">
            {rotulo}
          </span>
        ),
      )
    } else if (m[3]) {
      const p = /^(!?)\[([^\]]*)\]\(([^)\s]+)/.exec(x)
      const url = p?.[3] ?? ''
      const rotulo = p?.[2] || url
      // Solo web y correo: un «javascript:» dentro de una nota no debe poder abrirse.
      if (p && !p[1] && /^(https?:|mailto:)/i.test(url)) salida.push(externo(url, rotulo, k))
      else salida.push(rotulo)
    } else if (m[4]) salida.push(<b key={k}>{enLinea(x.slice(2, -2), ir)}</b>)
    else if (m[5]) salida.push(<mark key={k}>{enLinea(x.slice(2, -2), ir)}</mark>)
    else if (m[6]) salida.push(<s key={k}>{enLinea(x.slice(2, -2), ir)}</s>)
    else if (m[7] || m[8]) salida.push(<i key={k}>{enLinea(x.slice(1, -1), ir)}</i>)
    else salida.push(externo(x, x, k))
  }
  return salida
}

function externo(url: string, rotulo: string, key: number) {
  return (
    <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="enlace">
      {rotulo}
    </a>
  )
}
