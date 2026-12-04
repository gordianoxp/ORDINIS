import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

type CheckButtonProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  /** Cor do preenchimento quando marcado (padrão: azul-tinta). */
  color?: string
  disabled?: boolean
  className?: string
}

/** Marcador redondo de conclusão, acessível como caixa de seleção. */
export function CheckButton({ checked, onChange, label, color = '#6a55e6', disabled, className }: CheckButtonProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors',
        // área de toque ampliada (44px) sem mudar o desenho
        "after:absolute after:-inset-3 after:content-['']",
        'disabled:cursor-not-allowed disabled:opacity-50',
        !checked && 'border-muted/60 hover:border-text',
        className,
      )}
      style={checked ? { backgroundColor: color, borderColor: color } : undefined}
    >
      {checked && <Check className="size-3 text-white" strokeWidth={3} aria-hidden="true" />}
    </button>
  )
}
