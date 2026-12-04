import { useState } from 'react'
import { Check, Flame } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { categoryColorVar } from '@/components/ui/ColorDot'
import { formatDayMonth } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { statsOf, type StreakItem } from '../hooks/useStreaks'

export function EmojiTile({ emoji, color, className }: { emoji: string; color: string; className?: string }) {
  return (
    <span
      className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl', className)}
      style={{ backgroundColor: `color-mix(in srgb, ${categoryColorVar(color)} 16%, var(--surface))` }}
      aria-hidden="true"
    >
      {emoji}
    </span>
  )
}

type Props = { item: StreakItem; today: string; onToggleToday: () => Promise<unknown>; onOpen: () => void }

export function StreakCard({ item, today, onToggleToday, onOpen }: Props) {
  const { streak } = item
  const stats = statsOf(item, today)
  const color = categoryColorVar(streak.color)
  const [popped, setPopped] = useState(false)
  const [busy, setBusy] = useState(false)
  const notStarted = streak.start_date > today

  const barValue = stats.goalProgress ?? (stats.nextMilestone ? Math.round((stats.current / stats.nextMilestone) * 100) : 100)
  const barLabel =
    streak.goal_days != null
      ? `${stats.totalDone} de ${streak.goal_days} dias`
      : stats.nextMilestone
        ? `Próxima conquista: ${stats.nextMilestone} dias`
        : 'Todas as conquistas alcançadas'

  async function toggle() {
    setBusy(true)
    const result = await onToggleToday()
    setBusy(false)
    if (result === true) {
      setPopped(true)
      window.setTimeout(() => setPopped(false), 600)
    }
  }

  return (
    <li className="flex flex-col gap-4 card-surface rounded-2xl border border-border bg-surface p-5">
      <button type="button" onClick={onOpen} className="flex items-center gap-3 rounded-lg text-left">
        <EmojiTile emoji={streak.emoji} color={streak.color} />
        <span className="min-w-0">
          <span className="block truncate font-serif text-lg font-medium leading-tight text-text">{streak.name}</span>
          {streak.description && <span className="block truncate text-sm text-muted">{streak.description}</span>}
        </span>
      </button>

      <div className="flex items-end justify-between gap-4">
        <div className="flex items-center gap-2">
          <Flame className={cn('size-8', popped && 'animate-pop')} style={{ color: stats.current > 0 ? color : 'var(--text-muted)' }} strokeWidth={1.75} aria-hidden="true" />
          <div className="leading-none">
            <span className="font-serif text-4xl font-medium tabular-nums text-text">{stats.current}</span>
            <span className="ml-1.5 text-sm text-muted">{stats.current === 1 ? 'dia seguido' : 'dias seguidos'}</span>
          </div>
        </div>
        <dl className="flex gap-4 text-right text-xs text-muted">
          <div>
            <dt>Maior</dt>
            <dd className="text-sm tabular-nums text-text">{stats.best}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd className="text-sm tabular-nums text-text">{stats.totalDone}</dd>
          </div>
        </dl>
      </div>

      <div>
        <div
          role="progressbar"
          aria-label={barLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={barValue}
          className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
        >
          <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${barValue}%`, backgroundColor: color }} />
        </div>
        <p className="mt-1.5 text-xs text-muted">{barLabel}</p>
      </div>

      {notStarted ? (
        <Button variant="secondary" disabled>
          Começa em {formatDayMonth(streak.start_date)}
        </Button>
      ) : stats.doneToday ? (
        <Button variant="secondary" onClick={toggle} loading={busy} aria-label={`Desfazer conclusão de hoje: ${streak.name}`} className={cn(popped && 'animate-glow')}>
          <Check className="size-4" aria-hidden="true" />
          Concluído hoje
        </Button>
      ) : (
        <div className="space-y-1.5">
          <Button
            onClick={toggle}
            loading={busy}
            variant={stats.todayRequired ? 'primary' : 'secondary'}
            className="w-full"
            style={stats.todayRequired ? { backgroundColor: color, color: 'var(--primary-fg)' } : undefined}
          >
            {stats.todayRequired ? 'Marcar como concluído' : 'Registrar mesmo assim'}
          </Button>
          {!stats.todayRequired && <p className="text-center text-xs text-muted">Hoje não faz parte da frequência: sua sequência está segura.</p>}
        </div>
      )}
    </li>
  )
}
