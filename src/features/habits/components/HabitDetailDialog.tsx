import { useMemo, useState } from 'react'
import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { addDays, monthGrid, startOfMonth } from '@/lib/dates'
import { todayIn } from '@/lib/zoned'
import { useHabitActions, useHabitLogs } from '../hooks/useHabits'
import { buildLogMaps, describeFrequency, habitStats } from '../lib/habitStats'
import type { Habit } from '../types'
import { ConsistencyCalendar } from './ConsistencyCalendar'

type Props = { habit: Habit | null; onClose: () => void; onEdit: (habit: Habit) => void }

export function HabitDetailDialog({ habit, onClose, onEdit }: Props) {
  return (
    <Dialog open={habit !== null} onClose={onClose} title={habit?.name ?? 'Hábito'} description={habit ? describeFrequency(habit) : undefined} size="lg">
      {habit && <Detail habit={habit} onClose={onClose} onEdit={onEdit} />}
    </Dialog>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-muted/70 px-4 py-3">
      <p className="font-serif text-2xl font-medium tabular-nums text-text">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  )
}

function Detail({ habit, onClose, onEdit }: { habit: Habit; onClose: () => void; onEdit: (habit: Habit) => void }) {
  const { data: profile } = useProfile()
  const wso = profile?.week_starts_on ?? 0
  const today = todayIn(safeTimezone(profile?.timezone))
  const actions = useHabitActions()
  const [month, setMonth] = useState(startOfMonth(today))

  const grid = monthGrid(month, wso)
  const monthLogs = useHabitLogs(grid[0]?.[0] ?? month, grid.at(-1)?.[6] ?? month)
  const recentLogs = useHabitLogs(addDays(today, -35), today)

  const monthMap = useMemo(() => buildLogMaps(monthLogs.data ?? []).get(habit.id) ?? new Map<string, number>(), [monthLogs.data, habit.id])
  const recentMap = useMemo(() => buildLogMaps(recentLogs.data ?? []).get(habit.id) ?? new Map<string, number>(), [recentLogs.data, habit.id])
  const stats = habitStats(habit, recentMap, today, wso)

  return (
    <div className="space-y-6">
      {habit.description && <p className="text-sm text-text">{habit.description}</p>}

      <div className="grid grid-cols-3 gap-3">
        <Tile label="Esta semana" value={`${stats.weekDone} de ${stats.weekTarget}`} />
        <Tile label={stats.rateLabel} value={stats.rate === null ? '—' : `${stats.rate}%`} />
        <Tile label="Dias concluídos no mês" value={String(stats.monthDone)} />
      </div>

      <div>
        <ConsistencyCalendar
          habit={habit}
          logs={monthMap}
          month={month}
          today={today}
          weekStartsOn={wso}
          onMonthChange={setMonth}
          onToggleDay={(date, done) => void actions.setLog(habit.id, date, done ? 0 : habit.daily_target)}
        />
        <p className="mt-3 text-xs text-muted">Toque em um dia para marcar ou desmarcar, inclusive dias passados.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button
          variant="ghost"
          className="text-danger hover:bg-danger-bg"
          onClick={async () => {
            if (await actions.remove(habit)) onClose()
          }}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Excluir
        </Button>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              if (await actions.archive(habit, !habit.archived_at)) onClose()
            }}
          >
            {habit.archived_at ? <ArchiveRestore className="size-4" aria-hidden="true" /> : <Archive className="size-4" aria-hidden="true" />}
            {habit.archived_at ? 'Reativar' : 'Arquivar'}
          </Button>
          <Button onClick={() => onEdit(habit)}>
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Button>
        </div>
      </div>
    </div>
  )
}
