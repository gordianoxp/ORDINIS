import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Option<T extends string> = { value: T; label: ReactNode; count?: number; ariaLabel?: string }

type SegmentedProps<T extends string> = {
  value: T
  onChange: (value: T) => void
  options: Option<T>[]
  label: string
  className?: string
}

/** Alternância entre visões (grupo de botões com estado "pressionado"). */
export function Segmented<T extends string>({ value, onChange, options, label, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn('inline-flex flex-wrap gap-1 rounded-xl border border-border bg-bg/60 p-1', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex min-h-10 items-center sm:min-h-8 gap-1.5 rounded-lg px-3 text-sm transition-colors',
              active ? 'bg-surface-muted font-medium text-text shadow-sm ring-1 ring-primary/30' : 'text-muted hover:text-text',
            )}
          >
            {option.label}
            {option.count !== undefined && option.count > 0 && (
              <span className={cn('rounded-full px-1.5 text-xs tabular-nums', active ? 'bg-accent-soft text-text' : 'text-muted')}>
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
