import { cn } from '@/lib/utils'

export const CATEGORY_COLORS = ['blue', 'teal', 'green', 'violet', 'amber', 'rose', 'slate'] as const
export type CategoryColor = (typeof CATEGORY_COLORS)[number]
export const STREAK_COLORS = [...CATEGORY_COLORS, 'orange'] as const
export type StreakColor = (typeof STREAK_COLORS)[number]
export const COLOR_LABEL: Record<string, string> = {
  orange: 'Laranja',
  blue: 'Azul',
  teal: 'Verde-água',
  green: 'Verde',
  violet: 'Violeta',
  amber: 'Âmbar',
  rose: 'Rosa',
  slate: 'Cinza',
}

export const categoryColorVar = (color: string) => `var(--c-${color})`

export function ColorDot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-2.5 shrink-0 rounded-full', className)}
      style={{ backgroundColor: categoryColorVar(color) }}
    />
  )
}

/** Seletor de cor: poucas opções suaves. */
export function ColorPicker<T extends string = CategoryColor>({ value, onChange, colors }: { value: T; onChange: (color: T) => void; colors?: readonly T[] }) {
  const palette = (colors ?? CATEGORY_COLORS) as readonly T[]
  return (
    <div role="radiogroup" aria-label="Cor" className="flex flex-wrap gap-2">
      {palette.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={COLOR_LABEL[color]}
          title={COLOR_LABEL[color]}
          onClick={() => onChange(color)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full border-2 transition-colors',
            value === color ? 'border-text' : 'border-transparent hover:border-border',
          )}
        >
          <ColorDot color={color} className="size-4" />
        </button>
      ))}
    </div>
  )
}
