import { useId } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { cn } from '@/lib/utils'
import { WEEKDAY_SHORT, weekdayOrder } from '@/lib/dates'
import type { RecurrenceDraft } from '@/lib/recurrenceDraft'

type Props = {
  value: RecurrenceDraft
  onChange: (value: RecurrenceDraft) => void
  weekStartsOn: 0 | 1
  freqError?: string
  intervalError?: string
  untilError?: string
}

const UNITS = {
  daily: ['dia', 'dias'],
  weekly: ['semana', 'semanas'],
  monthly: ['mês', 'meses'],
  yearly: ['ano', 'anos'],
} as const

/** Repetição: não repete, diária, semanal (com dias), mensal ou anual, com data final opcional. */
export function RecurrenceField({ value, onChange, weekStartsOn, freqError, intervalError, untilError }: Props) {
  const id = useId()
  const set = (patch: Partial<RecurrenceDraft>) => onChange({ ...value, ...patch })
  const unit = value.freq === 'none' ? null : UNITS[value.freq][value.interval === 1 ? 0 : 1]

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={`${id}-freq`} className="mb-1.5 block text-sm font-medium text-text">
          Repetição
        </label>
        <Select
          id={`${id}-freq`}
          value={value.freq}
          aria-invalid={freqError ? true : undefined}
          onChange={(event) => set({ freq: event.target.value as RecurrenceDraft['freq'] })}
        >
          <option value="none">Não repete</option>
          <option value="daily">Diariamente</option>
          <option value="weekly">Semanalmente</option>
          <option value="monthly">Mensalmente</option>
          <option value="yearly">Anualmente</option>
        </Select>
        {freqError && <p role="alert" className="mt-1.5 text-xs text-danger">{freqError}</p>}
      </div>

      {value.freq !== 'none' && (
        <div className="space-y-3 rounded-lg bg-surface-muted/60 p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-text">
            <label htmlFor={`${id}-interval`}>A cada</label>
            <Input
              id={`${id}-interval`}
              type="number"
              min={1}
              max={99}
              inputMode="numeric"
              className="w-20"
              value={Number.isFinite(value.interval) ? value.interval : ''}
              aria-invalid={intervalError ? true : undefined}
              onChange={(event) => set({ interval: event.target.value === '' ? Number.NaN : Number(event.target.value) })}
            />
            <span>{unit}</span>
          </div>
          {intervalError && <p role="alert" className="text-xs text-danger">{intervalError}</p>}

          {value.freq === 'weekly' && (
            <fieldset>
              <legend className="mb-1.5 text-xs text-muted">Nos dias (se nenhum for marcado, repete no mesmo dia da semana do prazo)</legend>
              <div className="flex flex-wrap gap-1.5">
                {weekdayOrder(weekStartsOn).map((day) => {
                  const active = value.weekdays.includes(day)
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        set({ weekdays: active ? value.weekdays.filter((d) => d !== day) : [...value.weekdays, day] })
                      }
                      className={cn(
                        'min-h-10 min-w-11 rounded-lg border px-2 text-sm transition-colors',
                        active ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface text-muted hover:text-text',
                      )}
                    >
                      {WEEKDAY_SHORT[day]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="flex flex-wrap items-center gap-2 text-sm text-text">
            <label htmlFor={`${id}-until`}>Termina em</label>
            <Input
              id={`${id}-until`}
              type="date"
              className="w-44"
              value={value.until}
              aria-invalid={untilError ? true : undefined}
              onChange={(event) => set({ until: event.target.value })}
            />
            <span className="text-xs text-muted">(opcional)</span>
          </div>
          {untilError && <p role="alert" className="text-xs text-danger">{untilError}</p>}
        </div>
      )}
    </div>
  )
}
