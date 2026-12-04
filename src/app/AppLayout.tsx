import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Brand } from '@/components/shared/Brand'
import { useToast } from '@/components/shared/Toast'
import { useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile'
import { cn } from '@/lib/utils'
import { ReminderCenter } from '@/features/reminders/ReminderCenter'
import { RealtimeSync } from './RealtimeSync'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

/**
 * Estrutura do app: menu lateral recolhível (computador/tablet) e gaveta (celular).
 * O estado "recolhido" é salvo no perfil e acompanha o usuário entre dispositivos.
 */
export function AppLayout() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const { toast } = useToast()
  const location = useLocation()

  const collapsed = profile?.sidebar_collapsed ?? false
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)

  function toggleCollapsed() {
    update.mutate(
      { sidebar_collapsed: !collapsed },
      { onError: () => toast('Não foi possível salvar a preferência do menu.', 'error') },
    )
  }

  // Fecha a gaveta ao navegar
  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  // Gaveta: foco ao abrir, Esc para fechar, foco de volta ao botão ao fechar
  useEffect(() => {
    if (!drawerOpen) return
    const button = menuButtonRef.current
    drawerRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      button?.focus()
    }
  }, [drawerOpen])

  return (
    <>
      <RealtimeSync />
      <ReminderCenter />
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-lg bg-surface px-4 py-2 text-sm text-text focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Ir para o conteúdo
      </a>

      {/* "inert" impede o foco no resto da página enquanto a gaveta está aberta */}
      <div className="ambient flex min-h-full" inert={drawerOpen}>
        <aside
          className={cn(
            'glass sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-border lg:block',
            'transition-[width] duration-200 motion-reduce:transition-none',
            collapsed ? 'w-[68px]' : 'w-64',
          )}
        >
          <Sidebar variant="desktop" collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass sticky top-0 z-30 flex items-center gap-3 border-b border-border safe-pt safe-pl safe-pr pb-3 lg:hidden">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={drawerOpen}
              className="-ml-2.5 flex size-11 items-center justify-center rounded-lg text-text transition-colors hover:bg-surface-muted"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <Brand />
          </header>

          <main
            id="conteudo"
            tabIndex={-1}
            className="pb-nav mx-auto w-full max-w-6xl flex-1 px-4 pt-5 focus:outline-none sm:px-8 sm:pt-10"
          >
            <Outlet />
          </main>
        </div>

        <BottomNav onOpenMenu={() => setDrawerOpen(true)} menuOpen={drawerOpen} />
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
            tabIndex={-1}
            className="drawer-in absolute inset-y-0 left-0 w-80 max-w-[88vw] overflow-y-auto border-r border-border bg-surface shadow-[var(--shadow-pop)] focus:outline-none"
          >
            <Sidebar
              variant="drawer"
              collapsed={false}
              onToggleCollapsed={toggleCollapsed}
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  )
}
