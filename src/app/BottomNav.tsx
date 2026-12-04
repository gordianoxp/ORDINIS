import { NavLink } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { cn } from '@/lib/utils'
import { PRIMARY_NAV } from './navigation'

/** Atalhos fixos na parte de baixo do celular (alcance do polegar). O resto fica em "Mais". */
const SHORTCUT_IDS = ['dashboard', 'tarefas', 'calendario', 'habitos']
const SHORTCUTS = PRIMARY_NAV.filter((item) => SHORTCUT_IDS.includes(item.id))

type BottomNavProps = {
  onOpenMenu: () => void
  menuOpen: boolean
}

export function BottomNav({ onOpenMenu, menuOpen }: BottomNavProps) {
  const itemClass =
    'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium leading-none transition-colors'

  return (
    <nav
      aria-label="Atalhos"
      className="glass safe-pb safe-pl safe-pr fixed inset-x-0 bottom-0 z-30 border-t border-border pt-1.5 lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch gap-1">
        {SHORTCUTS.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.id} className="flex flex-1">
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) => cn(itemClass, isActive ? 'text-text' : 'text-muted active:bg-surface-muted/70')}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 top-0 h-[3px] rounded-full"
                        style={{ backgroundColor: item.module ? moduleColor(item.module) : 'var(--primary)' }}
                      />
                    )}
                    <span style={item.module ? { color: moduleColor(item.module) } : undefined}>
                      <Icon className="size-[22px]" strokeWidth={isActive ? 2 : 1.75} aria-hidden="true" />
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            className={cn(itemClass, 'text-muted active:bg-surface-muted/70')}
          >
            <Menu className="size-[22px]" strokeWidth={1.75} aria-hidden="true" />
            <span>Mais</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
