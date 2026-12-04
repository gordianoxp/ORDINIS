import { useState } from 'react'
import { Check, Info, LayoutGrid, Moon, RotateCcw, SlidersHorizontal, Sun, Sunrise, Sunset } from 'lucide-react'
import { ArcsPattern } from '@/components/shared/ArcsPattern'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { useAuth } from '@/features/auth/AuthProvider'
import { EventDialog } from '@/features/calendar/components/EventDialog'
import { TransactionDialog } from '@/features/finance/components/TransactionDialog'
import { GoalDialog } from '@/features/goals/components/GoalDialog'
import { ProjectDialog } from '@/features/projects/components/ProjectDialog'
import { HabitDialog } from '@/features/habits/components/HabitDialog'
import { useHabitActions } from '@/features/habits/hooks/useHabits'
import { useStreakActions } from '@/features/streaks/hooks/useStreaks'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { TaskDialog } from '@/features/tasks/components/TaskDialog'
import { useTaskActions } from '@/features/tasks/hooks/useTasks'
import type { Task } from '@/features/tasks/types'
import { formatLongDate, greetingFor } from '@/lib/date'
import { usePageTitle } from '@/lib/usePageTitle'
import { firstName } from '@/lib/utils'
import { TodayLiturgyChip } from '@/features/spiritual/components/TodayLiturgyChip'
import { WidgetCard } from '../components/WidgetCard'
import { WIDGETS, type CreateKind } from '../components/widgets'
import { useDashboardData } from '../hooks/useDashboardData'
import { useDashboardLayout } from '../hooks/useDashboardLayout'
import { summarizeDay } from '../lib/dashboardData'
import { moveWidget, setWidgetVisible, type WidgetId } from '../lib/layout'

function DayRing({ nowMinutes }: { nowMinutes: number }) {
  const hour = Math.floor(nowMinutes / 60)
  const Icon = hour >= 5 && hour < 11 ? Sunrise : hour >= 11 && hour < 17 ? Sun : hour >= 17 && hour < 20 ? Sunset : Moon
  const percent = (nowMinutes / 1440) * 100
  return (
    <div className="flex items-center gap-3">
      <ProgressRing value={percent} size={72} stroke={5} label="Quanto do dia já passou">
        <Icon className="size-6 text-primary" strokeWidth={1.5} aria-hidden="true" />
      </ProgressRing>
      <div className="leading-tight">
        <p className="font-serif text-2xl font-medium tabular-nums text-text">{Math.round(percent)}%</p>
        <p className="text-xs text-muted">do dia</p>
      </div>
    </div>
  )
}

export function DashboardPage() {
  usePageTitle('Dashboard')
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const { layout, save, reset } = useDashboardLayout()
  const { data, loading, failed, now, timeZone, nowMinutes } = useDashboardData()
  const taskActions = useTaskActions()
  const habitActions = useHabitActions()
  const streakActions = useStreakActions()

  const [customizing, setCustomizing] = useState(false)
  const [demo, setDemo] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [dialog, setDialog] = useState<{ kind: CreateKind | null; task: Task | null }>({ kind: null, task: null })

  const name = firstName(profile?.full_name) || firstName(user?.email?.split('@')[0])
  const shown = customizing ? layout.widgets : layout.widgets.filter((widget) => widget.visible)
  const closeDialog = () => setDialog((d) => ({ ...d, kind: null }))

  function move(id: WidgetId, direction: -1 | 1) {
    const next = moveWidget(layout, id, direction)
    if (next === layout) return
    save(next)
    const position = next.widgets.findIndex((widget) => widget.id === id) + 1
    setAnnouncement(`${WIDGETS[id].title} movido para a posição ${position} de ${next.widgets.length}.`)
  }

  function toggle(id: WidgetId, visible: boolean) {
    save(setWidgetVisible(layout, id, visible))
    setAnnouncement(`${WIDGETS[id].title} ${visible ? 'visível' : 'oculto'}.`)
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden card-surface rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 size-96 rounded-full bg-primary/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-blue/10 blur-3xl" />
        <ArcsPattern className="pointer-events-none absolute -bottom-24 -right-16 size-80 text-primary opacity-[0.09]" />
        <div className="relative flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-gold">Seu dia</p>
            <h1 className="gradient-text font-serif text-3xl font-medium tracking-tight sm:text-5xl">
              {greetingFor(now, timeZone)}
              {name ? `, ${name}` : ''}
            </h1>
            <p className="mt-2 text-muted">{formatLongDate(now, timeZone)}</p>
            <p className="mt-3 max-w-md text-[0.95rem] text-text">{loading ? 'Montando o seu dia…' : demo ? 'Exemplo de como o seu painel pode ficar.' : summarizeDay(data)}</p>
            {!demo && <TodayLiturgyChip />}
          </div>
          <div className="glass rounded-xl border border-border px-4 py-3"><DayRing nowMinutes={nowMinutes} /></div>
        </div>

        <div className="relative mt-6 flex flex-wrap gap-2">
          <Button variant="secondary" aria-pressed={demo} onClick={() => setDemo((value) => !value)}>
            <LayoutGrid className="size-4" aria-hidden="true" />
            {demo ? 'Voltar aos meus dados' : 'Ver exemplo'}
          </Button>
          <Button variant={customizing ? 'primary' : 'secondary'} aria-pressed={customizing} onClick={() => setCustomizing((value) => !value)}>
            {customizing ? <Check className="size-4" aria-hidden="true" /> : <SlidersHorizontal className="size-4" aria-hidden="true" />}
            {customizing ? 'Concluir' : 'Personalizar'}
          </Button>
        </div>
      </section>

      {failed && <Alert>Não foi possível carregar alguns dados. Confira se as migrações do banco foram aplicadas e recarregue a página.</Alert>}

      {demo && (
        <div role="note" className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted px-3.5 py-3 text-sm text-text">
          <Info className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
          <p>
            Você está vendo <strong>dados de demonstração</strong>. Eles são fictícios, servem só para visualizar o painel e não são salvos.
          </p>
        </div>
      )}

      {customizing && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-primary/40 px-3.5 py-3 text-sm">
          <p className="text-text">Use as setas para reordenar e o olho para ocultar ou mostrar. As mudanças são salvas automaticamente.</p>
          <Button variant="ghost" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Restaurar padrão
          </Button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-text">Todos os widgets estão ocultos.</p>
          <p className="mt-1 text-sm text-muted">Use “Personalizar” para escolher o que mostrar no seu painel.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((widget, index) => {
            const def = WIDGETS[widget.id]
            return (
              <li key={widget.id}>
                <WidgetCard
                  title={def.title}
                  icon={def.icon}
                  module={def.module}
                  tag={demo && widget.id !== 'quick-create' ? 'Exemplo' : def.soon ? 'Em breve' : undefined}
                  edit={
                    customizing
                      ? {
                          visible: widget.visible,
                          canMoveUp: index > 0,
                          canMoveDown: index < shown.length - 1,
                          onMove: (direction) => move(widget.id, direction),
                          onToggleVisible: () => toggle(widget.id, !widget.visible),
                        }
                      : undefined
                  }
                >
                  {def.render({
                    demo,
                    loading,
                    data,
                    onCreate: (kind) => setDialog({ kind, task: null }),
                    onOpenTask: (task) => setDialog({ kind: 'task', task }),
                    onToggleTask: (task) => void taskActions.setStatus(task, 'done'),
                    onSetHabit: (habit, value) => void habitActions.setLog(habit.id, data.today, value),
                    onToggleStreak: (item) => void streakActions.toggleDay(item, data.today, data.today),
                  })}
                </WidgetCard>
              </li>
            )
          })}
        </ul>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <TaskDialog open={dialog.kind === 'task'} task={dialog.task} onClose={closeDialog} />
      <EventDialog open={dialog.kind === 'event'} defaults={{ date: data.today }} onClose={closeDialog} />
      <HabitDialog open={dialog.kind === 'habit'} onClose={closeDialog} />
      <GoalDialog open={dialog.kind === 'goal'} onClose={closeDialog} />
      <TransactionDialog open={dialog.kind === 'transaction'} onClose={closeDialog} />
      <ProjectDialog open={dialog.kind === 'project'} onClose={closeDialog} />
    </div>
  )
}
