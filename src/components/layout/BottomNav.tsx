import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { cx } from '../../lib/cx'
import { useKeyboardInset } from '../../hooks/useKeyboardInset'
import { QuickAddSheet } from '../QuickAddSheet'
import { MOBILE_ITEMS, type NavItem } from './navItems'

function Pestana({ to, label, Icon, end }: NavItem) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'group flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-colors',
          isActive ? 'text-content' : 'text-content-muted hover:text-content',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cx(
              'grid h-8 w-14 place-items-center rounded-full transition-colors duration-200',
              isActive ? 'bg-brand text-brand-on' : 'group-active:bg-surface-2',
            )}
          >
            <Icon size={22} strokeWidth={isActive ? 2.1 : 1.8} aria-hidden />
          </span>
          <span className={cx('max-w-full truncate text-micro tracking-normal', !isActive && 'font-medium')}>
            {label}
          </span>
        </>
      )}
    </NavLink>
  )
}

/**
 * Navegación de móvil: una barra blanca (grafito en el oscuro) pegada al borde, con icono
 * y nombre, la activa sobre una píldora lima y el «+» levantado en el centro. En
 * escritorio la sustituye el rail de iconos.
 *
 * Va ANCLADA y no flotando: la píldora de antes dejaba por debajo un hueco vacío que en
 * el iPhone se veía como si la app no llegara al final de la pantalla. Ahora el fondo de
 * la barra baja hasta el borde físico y por dentro deja sitio al indicador de inicio.
 *
 * Se coloca con `position: absolute` dentro del armazón, NO con `fixed`. El armazón mide
 * exactamente la pantalla y el scroll vive en `#app-scroll`, así que la barra no se mueve
 * con el rebote de iOS ni al abrirse el teclado.
 *
 * Mientras el teclado está abierto se esconde: taparía el campo que se está llenando.
 */
export function BottomNav() {
  const teclado = useKeyboardInset()
  const [anadir, setAnadir] = useState(false)
  const [primeras, ultimas] = [MOBILE_ITEMS.slice(0, 2), MOBILE_ITEMS.slice(2)]

  return (
    <>
      <nav
        aria-label="Secciones"
        className={cx(
          'absolute inset-x-0 bottom-0 z-30 rounded-t-[28px] border-t border-line bg-surface shadow-barra lg:hidden',
          // El indicador de inicio de iOS ocupa menos que su zona segura entera: con 10 px
          // menos los nombres quedan a buena altura para el pulgar sin tocarlo.
          'pb-[max(0.375rem,calc(env(safe-area-inset-bottom)-0.625rem))]',
          teclado > 0 && 'hidden',
        )}
      >
        {/* Si cambia este alto, cambia también el margen del aviso de guardado (ui/Aviso.tsx). */}
        <div className="mx-auto flex h-[66px] max-w-md items-center px-1 pt-1">
          {primeras.map((item) => (
            <Pestana key={item.to} {...item} />
          ))}
          <div className="flex w-16 shrink-0 justify-center">
            <button
              type="button"
              onClick={() => setAnadir(true)}
              aria-label="Añadir"
              // El aro del color de la barra lo recorta del borde: se lee como una pieza aparte.
              className="-mt-7 grid h-[60px] w-[60px] place-items-center rounded-full bg-primary text-primary-on shadow-lg ring-[5px] ring-surface transition-transform active:scale-95"
            >
              <Plus size={26} strokeWidth={2.2} aria-hidden />
            </button>
          </div>
          {ultimas.map((item) => (
            <Pestana key={item.to} {...item} />
          ))}
        </div>
      </nav>
      <QuickAddSheet open={anadir} onClose={() => setAnadir(false)} />
    </>
  )
}
