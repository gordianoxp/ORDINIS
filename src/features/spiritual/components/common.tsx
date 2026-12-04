import { useState, type ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import type { IconComponent } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import type { LiturgicalColor } from '../lib/liturgy'

export const LITURGICAL_COLOR_CSS: Record<LiturgicalColor, string> = {
  white: '#f1efe6',
  red: '#d9534f',
  green: '#4f9d69',
  violet: '#8a6fd6',
  black: '#2b2b33',
  rose: '#e59ab8',
}

/** Pequeno disco com a cor litúrgica (com filete, para ser visível também o branco e o preto). */
export function ColorDot({ color, className }: { color: LiturgicalColor; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-2.5 shrink-0 rounded-full ring-1 ring-inset ring-white/30', className)}
      style={{ backgroundColor: LITURGICAL_COLOR_CSS[color] }}
    />
  )
}

export function PrivacyNote({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3 text-sm text-muted">
      <Lock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function SpEmpty({ icon: Icon, title, text, children }: { icon: IconComponent; title: string; text: string; children?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-4 py-12 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-muted text-gold">
        <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div>
        <p className="font-serif text-xl text-text">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      </div>
      {children}
    </Card>
  )
}

type ConfirmProps = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => Promise<unknown> | unknown
  onClose: () => void
}

/** Confirmação para exclusões definitivas (os registros espirituais não usam "desfazer": são removidos de fato). */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Excluir', onConfirm, onClose }: ConfirmProps) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-sm text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          loading={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await onConfirm()
            } finally {
              setBusy(false)
            }
            onClose()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}

/** Filtro por etiqueta/categoria em forma de chips. */
export function Chips<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-full border px-3 py-1 text-sm transition-colors',
            value === o.value ? 'border-primary/50 bg-primary/15 text-text' : 'border-border text-muted hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Barra de progresso fina (sem competição: só mostra o caminho). */
export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
      <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${percent}%`, backgroundImage: 'linear-gradient(90deg, var(--primary), var(--blue))' }} />
    </div>
  )
}

export const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
