import { RefreshCw, Sparkles } from 'lucide-react'
import type { Task } from '../../data/schoolTypes'
import { cx } from '../../lib/cx'
import { Button } from '../ui/Button'
import { TextArea } from '../ui/Field'
import { RichTextView } from '../ui/RichText'
import { ESTADO_CLAUDE } from './estadoClaude'

interface PedirAClaudeProps {
  activo: boolean
  onActivo: (activo: boolean) => void
  pedido: string
  onPedido: (pedido: string) => void
}

/** «¿Claude te ayuda?»: al activarlo se abre el campo para explicarle qué hay que hacer. */
export function PedirAClaude({ activo, onActivo, pedido, onPedido }: PedirAClaudeProps) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        onClick={() => onActivo(!activo)}
        className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-surface-2 px-3 text-left text-sm font-semibold text-content"
      >
        <Sparkles size={16} aria-hidden />
        <span className="flex-1">¿Claude te ayuda?</span>
        <span
          aria-hidden
          className={cx(
            'flex h-6 w-10 items-center rounded-full p-0.5 transition-colors',
            activo ? 'justify-end bg-brand' : 'justify-start bg-line-strong',
          )}
        >
          <span className="h-5 w-5 rounded-full bg-surface shadow-sm" />
        </span>
      </button>

      {activo && (
        <>
          <TextArea
            rows={3}
            value={pedido}
            onChange={(e) => onPedido(e.target.value)}
            aria-label="Explícale a Claude qué hay que hacer"
            placeholder="Explícale qué hay que hacer, para cuándo y dónde está la información…"
          />
          <p className="text-xs leading-snug text-content-subtle">
            Busca en tu Gmail, Drive, Notion y calendario, y te deja la ayuda aquí mismo.
          </p>
        </>
      )}
    </div>
  )
}

/** Cómo va la ayuda y lo que Claude dejó preparado. */
export function RespuestaDeClaude({
  task,
  onOtraVersion,
}: {
  task: Task
  onOtraVersion: () => void
}) {
  if (!task.claudeEstado) return null
  const terminado = task.claudeEstado === 'listo' || task.claudeEstado === 'necesita_dato'

  return (
    <section
      aria-label="Ayuda de Claude"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2 p-4"
    >
      <p className="flex items-start gap-2 text-sm font-semibold text-content">
        <Sparkles size={16} className="mt-0.5 shrink-0" aria-hidden />
        {ESTADO_CLAUDE[task.claudeEstado].texto}
      </p>
      {terminado && task.claudeRespuesta && (
        <RichTextView html={task.claudeRespuesta} className="break-words" />
      )}
      {terminado && (
        <Button variant="outline" size="sm" className="self-start" onClick={onOtraVersion}>
          <RefreshCw size={14} aria-hidden />
          Pedir otra versión
        </Button>
      )}
    </section>
  )
}
