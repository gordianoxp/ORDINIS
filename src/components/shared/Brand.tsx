import { cn } from '@/lib/utils'

/** Marca do Ordinis: um anel com um ponto central — o centro em torno do qual a vida se organiza. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="ordinis-mark" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8f7cf5" />
          <stop offset="1" stopColor="#528bee" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="11" stroke="url(#ordinis-mark)" strokeWidth="2.25" />
      <circle cx="16" cy="16" r="3" fill="var(--gold)" />
    </svg>
  )
}

type BrandProps = {
  className?: string
  showSlogan?: boolean
  /** Só o símbolo (menu lateral recolhido). */
  iconOnly?: boolean
}

export function Brand({ className, showSlogan = false, iconOnly = false }: BrandProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      <div className="flex items-center gap-2.5">
        <LogoMark className="size-7 shrink-0" />
        {iconOnly ? (
          <span className="sr-only">Ordinis</span>
        ) : (
          <span className="font-serif text-[1.5rem] font-medium leading-none tracking-tight text-text">Ordinis</span>
        )}
      </div>
      {showSlogan && !iconOnly && <span className="mt-2 text-sm text-muted">Ordem para a vida.</span>}
    </div>
  )
}
