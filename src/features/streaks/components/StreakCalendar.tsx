import { ChevronLeft, ChevronRight } from 'lucide-react'
import { categoryColorVar } from '@/components/ui/ColorDot'
import { IconButton } from '@/components/ui/IconButton'
import { addMonths, formatFullDate, formatMonthYear, monthGrid, parseISO, WEEKDAY_LETTER, weekdayOrder, type ISODate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { dayState, type DayState, type Schedule } from '../lib/streakLogic'

const LABEL: Record<DayState, string> = {
  done: 'concluído',
  missed: 'não realizado',
  rest: 'fora da frequência',
  pending: 'hoje, ainda não concluído',
  future: 'futuro',
  before: 'antes do início',
}

type Props = {
  month: ISODate
  today: ISODate
  start: ISODate
  color: string
  schedules: Schedule[]
  done: ReadonlySet<ISODate>
  weekStartsOn: 0 | 1
  onMonthChange: (month: ISODate) => void
  onToggleDay: (date: ISODate) => void
}

/** Calendário mensal: concluídos na cor da constância, não realizados e dias fora da frequência distintos. */
export function StreakCalendar({ month, today, start, color, schedules, done, weekStartsOn, onMonthChange, onToggleDay }: Props) {
  const weeks = monthGrid(month, weekStartsOn)
  const tint = categoryColorVar(color)
  const ctx = { today, start, schedules, done }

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
          const inMonth = date.slice(0, 7) === month.slice(0, 7)
          const state = dayState(date, ctx)
          const clickable = state !== 'future' && state !== 'before'
          return (
            <button
              key={date}
              type="button"
              disabled={!clickable}
              aria-label={`${formatFullDate(date)}: ${LABEL[state]}`}
              aria-pressed={state === 'done'}
              onClick={() => onToggleDay(date)}
              className={cn(
                'flex aspect-square items-center justify-center rounded-lg border text-sm tabular-nums transition-colors',
                !inMonth && 'opacity-30',
                state === 'done' && 'border-transparent font-medium text-primary-fg',
                state === 'missed' && 'border-dashed border-border text-muted hover:bg-surface-muted',
                state === 'rest' && 'border-transparent bg-surface-muted/60 text-muted/70 hover:bg-surface-muted',
                state === 'pending' && 'border-border text-text hover:bg-surface-muted',
                (state === 'future' || state === 'before') && 'cursor-default border-transparent text-muted/40',
                date === today && 'ring-2 ring-ring ring-offset-1 ring-offset-surface',
              )}
              style={state === 'done' ? { backgroundColor: tint } : undefined}
            >
              {parseISO(date).d}
            </button>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted" aria-label="Legenda">
        <li className="flex items-center gap-1.5"><span className="size-3 rounded" style={{ backgroundColor: tint }} />Concluído</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-dashed border-muted" />Não realizado</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded bg-surface-muted" />Fora da frequência</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded ring-2 ring-ring" />Hoje</li>
      </ul>
    </div>
  )
}
