import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { addMonths, formatFullDate, formatMonthYear, monthGrid, parseISO, WEEKDAY_LETTER, weekdayOrder, type ISODate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { cellState, type CellState } from '../lib/habitStats'
import type { Habit, LogMap } from '../types'

type Props = {
  habit: Habit
  logs: LogMap
  /** Qualquer data do mês exibido */
  month: ISODate
  today: ISODate
  weekStartsOn: 0 | 1
  onMonthChange: (month: ISODate) => void
  onToggleDay: (date: ISODate, currentlyDone: boolean) => void
}

const LABEL: Record<CellState, string> = {
  done: 'concluído',
  partial: 'parcial',
  open: 'não registrado',
  rest: 'sem previsão',
  future: 'futuro',
  before: 'antes do início',
}

/** Calendário de consistência: dias concluídos preenchidos; os demais ficam neutros, sem cobrança. */
export function ConsistencyCalendar({ habit, logs, month, today, weekStartsOn, onMonthChange, onToggleDay }: Props) {
  const weeks = monthGrid(month, weekStartsOn)
  const currentMonth = month.slice(0, 7)

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <IconButton label="Mês anterior" onClick={() => onMonthChange(addMonths(month, -1))}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </IconButton>
        <h3 className="font-serif text-lg font-medium capitalize text-text">{formatMonthYear(month)}</h3>
        <IconButton label="Próximo mês" onClick={() => onMonthChange(addMonths(month, 1))}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </IconButton>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted" aria-hidden="true">
        {weekdayOrder(weekStartsOn).map((d, i) => (
          <span key={i}>{WEEKDAY_LETTER[d]}</span>
        ))}
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {weeks.flat().map((date) => {
          const inMonth = date.slice(0, 7) === currentMonth
          const state = cellState(habit, logs, date, today)
          const clickable = state !== 'future' && state !== 'before'
          return (
            <button
              key={date}
              type="button"
              disabled={!clickable}
              aria-label={`${formatFullDate(date)}: ${LABEL[state]}`}
              aria-pressed={state === 'done'}
              onClick={() => onToggleDay(date, state === 'done')}
              className={cn(
                'flex aspect-square items-center justify-center rounded-lg border text-sm tabular-nums transition-colors',
                !inMonth && 'opacity-30',
                state === 'done' && 'border-transparent text-primary-fg',
                state === 'partial' && 'border-transparent',
                state === 'open' && 'border-border text-text hover:bg-surface-muted',
                state === 'rest' && 'border-transparent text-muted hover:bg-surface-muted',
                (state === 'future' || state === 'before') && 'cursor-default border-transparent text-muted/50',
                date === today && 'ring-2 ring-ring ring-offset-1 ring-offset-surface',
              )}
              style={
                state === 'done'
                  ? { backgroundColor: 'var(--m-habits)' }
                  : state === 'partial'
                    ? { backgroundColor: 'color-mix(in srgb, var(--m-habits) 28%, var(--surface))', color: 'var(--text)' }
                    : undefined
              }
            >
              {parseISO(date).d}
            </button>
          )
        })}
      </div>
    </div>
  )
}
