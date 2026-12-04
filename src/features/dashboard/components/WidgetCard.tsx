import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react'
import type { IconComponent } from '@/components/ui/icon'
import { ModuleIcon, type ModuleKey } from '@/components/ui/ModuleIcon'
import { cn } from '@/lib/utils'

export type WidgetEditControls = {
  visible: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (direction: -1 | 1) => void
  onToggleVisible: () => void
}

type WidgetCardProps = {
  title: string
  icon: IconComponent
  module?: ModuleKey
  /** Etiqueta discreta ao lado do título ("Em breve", "Exemplo"). */
  tag?: string
  edit?: WidgetEditControls
  children: ReactNode
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-text disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

export function WidgetCard({ title, icon, module, tag, edit, children }: WidgetCardProps) {
  const hidden = edit && !edit.visible
  return (
    <section
      aria-label={title}
      className={cn(
        'card-surface flex h-full flex-col rounded-xl border bg-surface p-5',
        edit ? 'border-dashed border-primary/40' : 'border-border',
        hidden && 'opacity-60',
      )}
    >
      <header className="mb-4 flex items-center gap-3">
        <ModuleIcon module={module} icon={icon} className="size-8 rounded-lg" iconClassName="size-4" />
        <h2 className="min-w-0 flex-1 truncate font-serif text-lg font-medium text-text">{title}</h2>
        {tag && !edit && <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">{tag}</span>}
        {edit && (
          <div className="-mr-1.5 flex shrink-0 items-center">
            <IconButton label={`Mover ${title} para cima`} disabled={!edit.canMoveUp} onClick={() => edit.onMove(-1)}>
              <ArrowUp className="size-4" aria-hidden="true" />
            </IconButton>
            <IconButton label={`Mover ${title} para baixo`} disabled={!edit.canMoveDown} onClick={() => edit.onMove(1)}>
              <ArrowDown className="size-4" aria-hidden="true" />
            </IconButton>
            <IconButton label={edit.visible ? `Ocultar ${title}` : `Mostrar ${title}`} onClick={edit.onToggleVisible}>
              {edit.visible ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
            </IconButton>
          </div>
        )}
      </header>
      {hidden ? <p className="text-sm text-muted">Oculto no painel. Use o olho para mostrar de novo.</p> : children}
    </section>
  )
}
