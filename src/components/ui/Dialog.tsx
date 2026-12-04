import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: 'md' | 'lg'
  children: ReactNode
}

/**
 * Janela modal baseada no elemento nativo <dialog>: foco preso na janela,
 * Esc para fechar e restauração do foco já vêm do navegador.
 * O conteúdo só existe enquanto aberta, então cada abertura começa com formulário limpo.
 */
export function Dialog({ open, onClose, title, description, size = 'md', children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      aria-label={title}
      className={cn(
        'sheet overscroll-contain card-surface border border-border bg-surface p-0 text-text',
        'shadow-[var(--shadow-pop)] backdrop:bg-black/60 backdrop:backdrop-blur-sm',
        // Celular: folha colada embaixo, largura total. A partir de sm: janela centralizada.
        'mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-b-none rounded-t-2xl border-b-0',
        'sm:m-auto sm:max-h-[90dvh] sm:w-[calc(100%-1.5rem)] sm:rounded-2xl sm:border-b',
        size === 'md' ? 'sm:max-w-lg' : 'sm:max-w-2xl',
      )}
    >
      {open && (
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
          <div aria-hidden="true" className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-border sm:hidden" />
          <header className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-medium leading-tight text-text">{title}</h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="-mr-2.5 -mt-1.5 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-text"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}
