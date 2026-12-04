import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Superfície em camadas: filete translúcido, brilho superior suave e sombra de profundidade. */
export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn('card-surface rounded-xl border border-border bg-surface p-5 sm:p-6', className)} {...props} />
}

export function CardHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <header className="mb-4">
      <h2 className="font-serif text-lg font-medium text-text">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </header>
  )
}
