import { Link } from 'react-router-dom'
import {
  ChevronRight,
  LayoutGrid,
  Notebook,
  Settings,
  Wallet,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { ThemeToggle } from '../components/ui/ThemeToggle'

interface HubLink {
  to: string
  Icon: LucideIcon
  label: string
  caption: string
  tone: string
}

const LINKS: HubLink[] = [
  { to: '/', Icon: LayoutGrid, label: 'Inicio', caption: 'Resumen: colegio, lo próximo y finanzas', tone: 'bg-cat-soft-amber text-cat-amber' },
  { to: '/memoria', Icon: Waypoints, label: 'Memoria', caption: 'Tus notas y cómo se conectan', tone: 'bg-cat-soft-fuchsia text-cat-fuchsia' },
  { to: '/clases', Icon: Notebook, label: 'Clases', caption: 'Próximas clases, tareas y exámenes', tone: 'bg-cat-soft-blue text-cat-blue' },
  { to: '/finanzas', Icon: Wallet, label: 'Finanzas', caption: 'Cuentas, gastos y ahorro', tone: 'bg-cat-soft-green text-cat-green' },
  { to: '/ajustes', Icon: Settings, label: 'Ajustes', caption: 'Cuenta, código y avisos', tone: 'bg-cat-soft-slate text-cat-slate' },
]

/** Índice de secciones para móvil. En escritorio el rail de iconos lleva a todo. */
export function Mas() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow="Todas las secciones" title="Más" />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="flex items-center gap-3 rounded-3xl border border-line bg-surface p-4 shadow-sm transition-colors hover:bg-surface-2 active:bg-surface-2"
          >
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${l.tone}`}>
              <l.Icon size={19} strokeWidth={2} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-content">{l.label}</p>
              <p className="truncate text-xs text-content-muted">{l.caption}</p>
            </div>
            <ChevronRight size={17} className="shrink-0 text-content-subtle" aria-hidden />
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-4 shadow-sm">
        <p className="text-sm font-semibold text-content">Tema</p>
        <ThemeToggle />
      </div>
    </div>
  )
}
