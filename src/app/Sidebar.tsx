import { Link, NavLink } from 'react-router-dom'
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Brand } from '@/components/shared/Brand'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import { friendlyError, signOut } from '@/features/auth/services/authService'
import { useAvatarUrl, useProfile } from '@/features/profile/hooks/useProfile'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { cn, initials } from '@/lib/utils'
import { PRIMARY_NAV, SETTINGS_NAV, type NavItem } from './navigation'

type SidebarProps = {
  /** "desktop": fixo na lateral (recolhível). "drawer": gaveta no celular. */
  variant: 'desktop' | 'drawer'
  collapsed: boolean
  onToggleCollapsed: () => void
  onClose?: () => void
}

function NavItemLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors lg:min-h-10',
          collapsed && 'justify-center px-0',
          'relative',
          isActive ? 'bg-gradient-to-r from-primary/15 to-transparent font-medium text-text ring-1 ring-inset ring-primary/20' : 'text-muted hover:bg-surface-muted/70 hover:text-text',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute inset-y-2 left-0 w-[3px] rounded-full shadow-[0_0_10px_currentColor]"
              style={{ backgroundColor: item.module ? moduleColor(item.module) : 'var(--primary)', color: item.module ? moduleColor(item.module) : 'var(--primary)' }}
            />
          )}
          <span className="flex shrink-0" style={item.module ? { color: moduleColor(item.module) } : undefined}>
            <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className={cn('truncate', collapsed && 'sr-only')}>{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

export function Sidebar({ variant, collapsed, onToggleCollapsed, onClose }: SidebarProps) {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const { data: avatarUrl } = useAvatarUrl(profile?.avatar_path)
  const { toast } = useToast()
  const isCollapsed = variant === 'desktop' && collapsed

  async function handleSignOut() {
    try {
      await signOut()
    } catch (error) {
      toast(friendlyError(error), 'error')
    }
  }

  return (
    <div
      className={cn(
        'flex h-full flex-col gap-4 py-4',
        variant === 'drawer' && 'pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]',
      )}
    >
      <div className={cn('flex items-center px-4', isCollapsed ? 'justify-center' : 'justify-between')}>
        <Brand iconOnly={isCollapsed} />
        {variant === 'drawer' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="-mr-2 flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-text"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-0.5">
          {PRIMARY_NAV.map((item) => (
            <li key={item.id}>
              <NavItemLink item={item} collapsed={isCollapsed} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-0.5 border-t border-border px-3 pt-3">
        <NavItemLink item={SETTINGS_NAV} collapsed={isCollapsed} />

        <Link
          to="/perfil"
          title={isCollapsed ? 'Meu perfil' : undefined}
          className={cn(
            'flex min-h-12 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-surface-muted',
            isCollapsed && 'justify-center px-0',
          )}
        >
          <Avatar
            src={avatarUrl}
            name={profile?.full_name}
            fallback={initials(profile?.full_name, user?.email)}
            className="size-8 text-xs"
          />
          <span className={cn('min-w-0 leading-tight', isCollapsed && 'sr-only')}>
            <span className="block truncate text-sm font-medium text-text">{profile?.full_name || 'Meu perfil'}</span>
            <span className="block truncate text-xs text-muted">{user?.email}</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          title={isCollapsed ? 'Sair' : undefined}
          className={cn(
            'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-text lg:min-h-10',
            isCollapsed && 'justify-center px-0',
          )}
        >
          <LogOut className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className={cn(isCollapsed && 'sr-only')}>Sair</span>
        </button>

        {variant === 'desktop' && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expandir menu' : undefined}
            className={cn(
              'flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-text',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className={cn(collapsed && 'sr-only')}>{collapsed ? 'Expandir menu' : 'Recolher menu'}</span>
          </button>
        )}
      </div>
    </div>
  )
}
