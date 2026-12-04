import { WEEKDAY_SHORT, weekdayOrder } from '@/lib/dates'
import { cn } from '@/lib/utils'

type Props = { value: number[]; onChange: (value: number[]) => void; weekStartsOn: 0 | 1; legend: string }

/** Escolha de dias da semana (0 = domingo). */
export function WeekdayPicker({ value, onChange, weekStartsOn, legend }: Props) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-text">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {weekdayOrder(weekStartsOn).map((day) => {
          const active = value.includes(day)
          return (
            <button
              key={day}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? value.filter((d) => d !== day) : [...value, day])}
              className={cn(
                'min-h-10 min-w-12 rounded-lg border px-2 text-sm transition-colors',
                active ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface text-muted hover:text-text',
              )}
            >
              {WEEKDAY_SHORT[day]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
