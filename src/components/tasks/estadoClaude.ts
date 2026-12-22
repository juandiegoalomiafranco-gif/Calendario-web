import type { EstadoClaude } from '../../data/schoolTypes'

export const ESTADO_CLAUDE: Record<EstadoClaude, { corto: string; texto: string }> = {
  en_cola: {
    corto: 'en cola',
    texto: 'En cola. Claude revisa cada hora, de 6 a. m. a 9 p. m.',
  },
  trabajando: { corto: 'trabajando', texto: 'Claude lo está estudiando ahora.' },
  listo: { corto: 'listo', texto: 'Esto es lo que preparó Claude.' },
  necesita_dato: {
    corto: 'necesita un dato',
    texto: 'A Claude le falta un dato. Añádelo abajo, en tu explicación, y guarda.',
  },
}
