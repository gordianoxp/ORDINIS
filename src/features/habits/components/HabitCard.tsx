import { Clock, Minus, Plus } from 'lucide-react'
import { CheckButton } from '@/components/ui/CheckButton'
import { IconButton } from '@/components/ui/IconButton'
import { moduleColor } from '@/components/ui/ModuleIcon'
import type { ISODate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { describeFrequency, habitStats, isDoneValue } from '../lib/habitStats'
import type { Habit, LogMap } from '../types'

type Props = {
  habit: Habit
  logs: LogMap
  today: ISODate
  weekStartsOn: 0 | 1
  onSetLog: (value: number) => void
  onOpen: () => void
}

/** Controle de registro do dia: marcador simples ou contador (+/−) quando a meta é maior que 1. */
export function HabitLogControl({ habit, value, onChange, compact = false }: { habit: Habit; value: number; onChange: (value: number) => void; compact?: boolean }) {
  const done = isDoneValue(habit, value)
  if (habit.daily_target === 1) {
    return (
      <CheckButton
        checked={done}
        onChange={(checked) => onChange(checked ? 1 : 0)}
        label={done ? `Desmarcar hábito de hoje: ${habit.name}` : `Concluir hábito de hoje: ${habit.name}`}
        color={moduleColor('habits')}
      />
    )
  }
  return (
    <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label={`Registro de hoje: ${habit.name}`}>
      <IconButton label={`Diminuir ${habit.name}`} className="size-7" disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>
        <Minus className="size-3.5" aria-hidden="true" />
      </IconButton>
      <span className={cn('min-w-12 text-center text-sm tabular-nums', done ? 'font-medium text-text' : 'text-muted', compact && 'min-w-10')}>
        {value}/{habit.daily_target}
      </span>
      <IconButton label={`Aumentar ${habit.name}`} className="size-7" onClick={() => onChange(value + 1)}>
        <Plus className="size-3.5" aria-hidden="true" />
      </IconButton>
    </div>
  )
}

export function HabitCard({ habit, logs, today, weekStartsOn, onSetLog, onOpen }: Props) {
  const value = logs.get(today) ?? 0
  const done = isDoneValue(habit, value)
  const stats = habitStats(habit, logs, today, weekStartsOn)
  const weekly = habit.frequency === 'weekly'

  return (
    <li className="flex items-start gap-3 card-surface rounded-xl border border-border bg-surface p-4">
      <HabitLogControl habit={habit} value={value} onChange={onSetLog} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 rounded text-left">
        <span className={cn('block text-[0.95rem] font-medium leading-snug', done ? 'text-muted' : 'text-text')}>{habit.name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
          {habit.time_of_day && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden="true" />
              {habit.time_of_day.slice(0, 5)}
            </span>
          )}
          <span>{describeFrequency(habit)}</span>
          {weekly && (
            <span>
              Esta semana: {stats.weekDone} de {stats.weekTarget}
            </span>
          )}
          {stats.rate !== null && (
            <span>
              {stats.rateLabel}: {stats.rate}%
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
