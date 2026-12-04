import type { ReactNode } from 'react'
import { CalendarClock, Circle, Flame, FolderKanban, ListChecks, Plus, Repeat, Sun, Target, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { CheckButton } from '@/components/ui/CheckButton'
import type { IconComponent } from '@/components/ui/icon'
import { moduleColor, type ModuleKey } from '@/components/ui/ModuleIcon'
import { Spinner } from '@/components/ui/Spinner'
import { HabitLogControl } from '@/features/habits/components/HabitCard'
import type { Habit } from '@/features/habits/types'
import type { StreakItem } from '@/features/streaks/hooks/useStreaks'
import { EmojiTile } from '@/features/streaks/components/StreakCard'
import { formatCents } from '@/features/finance/lib/financeStats'
import { dueLabel, isOverdue } from '@/features/tasks/lib/taskFormat'
import type { Task } from '@/features/tasks/types'
import { formatTime } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { DEMO } from '../lib/demoData'
import type { DashboardData } from '../lib/dashboardData'
import type { WidgetId } from '../lib/layout'

export type CreateKind = 'task' | 'event' | 'habit' | 'goal' | 'project' | 'transaction'

export type WidgetCtx = {
  demo: boolean
  loading: boolean
  data: DashboardData
  onCreate: (kind: CreateKind) => void
  onOpenTask: (task: Task) => void
  onToggleTask: (task: Task) => void
  onSetHabit: (habit: Habit, value: number) => void
  onToggleStreak: (item: StreakItem) => void
}

type WidgetDef = {
  title: string
  icon: IconComponent
  module?: ModuleKey
  /** Módulo ainda não liberado: mostra a etiqueta "Em breve". */
  soon?: boolean
  render: (ctx: WidgetCtx) => ReactNode
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>
}

function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="space-y-3">
      <Muted>{children}</Muted>
      {action}
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="mt-auto pt-4 text-sm text-muted underline-offset-4 hover:text-text hover:underline">
      {children}
    </Link>
  )
}

function ProgressBar({ value, label, color = 'var(--primary)' }: { value: number; label: string; color?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
    >
      <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
    </div>
  )
}

/** Conteúdo real: mostra um indicador enquanto os dados carregam. */
const real = (ctx: WidgetCtx, content: () => ReactNode) =>
  ctx.loading ? (
    <div className="flex justify-center py-4">
      <Spinner label="Carregando…" />
    </div>
  ) : (
    content()
  )

function StatTile({ value, label, module }: { value: number | string; label: string; module: ModuleKey }) {
  return (
    <li>
      <span className="block font-serif text-3xl font-medium leading-none" style={{ color: moduleColor(module) }}>
        {value}
      </span>
      <span className="mt-1.5 block text-sm leading-snug text-muted">{label}</span>
    </li>
  )
}

const QUICK_ENABLED: { label: string; kind: CreateKind }[] = [
  { label: 'Nova tarefa', kind: 'task' },
  { label: 'Novo compromisso', kind: 'event' },
  { label: 'Novo hábito', kind: 'habit' },
  { label: 'Novo objetivo', kind: 'goal' },
  { label: 'Novo projeto', kind: 'project' },
  { label: 'Novo lançamento', kind: 'transaction' },
]

export const WIDGETS: Record<WidgetId, WidgetDef> = {
  summary: {
    title: 'Resumo do dia',
    icon: Sun,
    render: (ctx) =>
      ctx.demo ? (
        <ul className="grid grid-cols-3 gap-3">
          {DEMO.summary.map((item, i) => (
            <StatTile key={item.label} value={item.value} label={item.label} module={(['calendar', 'tasks', 'habits'] as const)[i] ?? 'tasks'} />
          ))}
        </ul>
      ) : (
        real(ctx, () => (
          <ul className="grid grid-cols-3 gap-3">
            <StatTile value={ctx.data.eventsToday} label={ctx.data.eventsToday === 1 ? 'compromisso hoje' : 'compromissos hoje'} module="calendar" />
            <StatTile value={ctx.data.tasksToday.length} label={ctx.data.tasksToday.length === 1 ? 'tarefa para hoje' : 'tarefas para hoje'} module="tasks" />
            <StatTile value={ctx.data.pendingHabits.length} label={ctx.data.pendingHabits.length === 1 ? 'hábito pendente' : 'hábitos pendentes'} module="habits" />
          </ul>
        ))
      ),
  },

  appointments: {
    title: 'Próximos compromissos',
    icon: CalendarClock,
    module: 'calendar',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="divide-y divide-border">
          {DEMO.appointments.map((item) => (
            <li key={item.title} className="flex items-baseline gap-3 py-2 first:pt-0 last:pb-0">
              <span className="w-11 shrink-0 text-sm tabular-nums text-muted">{item.time}</span>
              <span className="text-text">{item.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.upcomingEvents.length === 0 ? (
            <Empty
              action={
                <Button variant="secondary" onClick={() => ctx.onCreate('event')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Novo compromisso
                </Button>
              }
            >
              Nenhum compromisso nos próximos 7 dias.
            </Empty>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {ctx.data.upcomingEvents.map((item) => (
                  <li key={item.key} className="flex items-baseline gap-3 py-2 first:pt-0 last:pb-0">
                    <span className="w-20 shrink-0 text-sm leading-tight text-muted">
                      <span className="block">{dueLabel(item.date, ctx.data.today)}</span>
                      <span className="block tabular-nums">{item.allDay ? 'Dia todo' : formatTime(item.startMin)}</span>
                    </span>
                    <span className="min-w-0 text-text">
                      {item.event.title}
                      {item.event.location && <span className="block truncate text-xs text-muted">{item.event.location}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <FooterLink to="/calendario">Abrir calendário</FooterLink>
            </>
          ),
        )
      ),
  },

  tasks: {
    title: 'Tarefas prioritárias',
    icon: ListChecks,
    module: 'tasks',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="divide-y divide-border">
          {DEMO.tasks.map((item) => (
            <li key={item.title} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <span className="text-text">{item.title}</span>
              <span className={cn('shrink-0 text-xs', item.priority === 'alta' ? 'text-danger' : 'text-muted')}>
                {item.due} · {item.priority}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.topTasks.length === 0 ? (
            <Empty
              action={
                <Button variant="secondary" onClick={() => ctx.onCreate('task')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Nova tarefa
                </Button>
              }
            >
              Nenhuma tarefa em aberto. Aproveite o dia!
            </Empty>
          ) : (
            <>
              <ul className="space-y-1">
                {ctx.data.topTasks.map((task) => (
                  <li key={task.id} className="flex items-start gap-3 py-1">
                    <CheckButton checked={false} onChange={() => ctx.onToggleTask(task)} label={`Concluir tarefa: ${task.title}`} color={moduleColor('tasks')} />
                    <button type="button" onClick={() => ctx.onOpenTask(task)} className="min-w-0 flex-1 rounded text-left">
                      <span className="block text-sm leading-snug text-text">{task.title}</span>
                      {task.due_date && (
                        <span className={cn('block text-xs', isOverdue(task, ctx.data.today) ? 'font-medium text-danger' : 'text-muted')}>
                          {dueLabel(task.due_date, ctx.data.today)}
                          {task.due_time ? ` · ${task.due_time.slice(0, 5)}` : ''}
                          {isOverdue(task, ctx.data.today) ? ' (atrasada)' : ''}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <FooterLink to="/tarefas">Ver todas as tarefas</FooterLink>
            </>
          ),
        )
      ),
  },

  habits: {
    title: 'Hábitos pendentes',
    icon: Repeat,
    module: 'habits',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="divide-y divide-border">
          {DEMO.habits.map((item) => (
            <li key={item.name} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <Circle className="size-4 shrink-0 text-muted" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1 text-text">{item.name}</span>
              <span className="text-sm tabular-nums text-muted">{item.time}</span>
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.pendingHabits.length === 0 ? (
            <Empty
              action={
                ctx.data.habitsToday.length === 0 ? (
                  <Button variant="secondary" onClick={() => ctx.onCreate('habit')}>
                    <Plus className="size-4" aria-hidden="true" />
                    Novo hábito
                  </Button>
                ) : undefined
              }
            >
              {ctx.data.habitsToday.length === 0 ? 'Nenhum hábito para hoje.' : 'Tudo registrado por hoje. Bom trabalho!'}
            </Empty>
          ) : (
            <>
              <ul className="space-y-2">
                {ctx.data.pendingHabits.map((habit) => (
                  <li key={habit.id} className="flex items-start gap-3">
                    <HabitLogControl
                      habit={habit}
                      value={ctx.data.habitLogs.get(habit.id)?.get(ctx.data.today) ?? 0}
                      onChange={(value) => ctx.onSetHabit(habit, value)}
                      compact
                    />
                    <span className="min-w-0 flex-1 text-sm leading-snug text-text">
                      {habit.name}
                      {habit.time_of_day && <span className="ml-2 text-xs tabular-nums text-muted">{habit.time_of_day.slice(0, 5)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <FooterLink to="/habitos">Abrir hábitos</FooterLink>
            </>
          ),
        )
      ),
  },

  streaks: {
    title: 'Constância',
    icon: Flame,
    module: 'streak',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="space-y-3">
          {[['📖', 'Leitura diária', 12], ['🙏', 'Oração', 30], ['🏋️', 'Academia', 4]].map(([emoji, name, days]) => (
            <li key={String(name)} className="flex items-center gap-3">
              <span className="text-xl" aria-hidden="true">{emoji}</span>
              <span className="flex-1 text-text">{name}</span>
              <span className="inline-flex items-center gap-1 text-sm tabular-nums text-muted">
                <Flame className="size-4" style={{ color: 'var(--m-streak)' }} aria-hidden="true" />
                {days}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.streaksActive === 0 ? (
            <Empty
              action={
                <Link to="/constancia" className="inline-flex min-h-10 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-muted">
                  Criar constância
                </Link>
              }
            >
              Crie sequências de dias para manter o que importa.
            </Empty>
          ) : ctx.data.streaksPending.length === 0 ? (
            <>
              <Muted>Todas as constâncias de hoje estão em dia. Bom trabalho!</Muted>
              <FooterLink to="/constancia">Abrir constâncias</FooterLink>
            </>
          ) : (
            <>
              <ul className="space-y-2.5">
                {ctx.data.streaksPending.map(({ item, stats }) => (
                  <li key={item.streak.id} className="flex items-center gap-3">
                    <EmojiTile emoji={item.streak.emoji} color={item.streak.color} className="size-9 text-lg" />
                    <span className="min-w-0 flex-1 text-sm leading-tight text-text">
                      <span className="block truncate">{item.streak.name}</span>
                      <span className="text-xs text-muted">{stats.current} {stats.current === 1 ? 'dia seguido' : 'dias seguidos'}</span>
                    </span>
                    <Button variant="secondary" className="min-h-8 px-3" onClick={() => ctx.onToggleStreak(item)} aria-label={`Concluir hoje: ${item.streak.name}`}>
                      Concluir
                    </Button>
                  </li>
                ))}
              </ul>
              <FooterLink to="/constancia">Abrir constâncias</FooterLink>
            </>
          ),
        )
      ),
  },

  goals: {
    title: 'Progresso dos objetivos',
    icon: Target,
    module: 'goals',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="space-y-4">
          {DEMO.goals.map((item) => (
            <li key={item.name}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="text-text">{item.name}</span>
                <span className="text-sm tabular-nums text-muted">{item.progress}%</span>
              </div>
              <ProgressBar value={item.progress} label={item.name} color={moduleColor('goals')} />
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.goalsTop.length === 0 ? (
            <Empty action={<Button variant="secondary" onClick={() => ctx.onCreate('goal')}><Plus className="size-4" aria-hidden="true" />Novo objetivo</Button>}>
              Acompanhe aqui o quanto você avançou em cada objetivo.
            </Empty>
          ) : (
            <>
              <ul className="space-y-4">
                {ctx.data.goalsTop.map(({ goal, percent }) => (
                  <li key={goal.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <span className="text-text">{goal.name}</span>
                      <span className="text-sm tabular-nums text-muted">{percent}%</span>
                    </div>
                    <ProgressBar value={percent} label={goal.name} color={moduleColor('goals')} />
                  </li>
                ))}
              </ul>
              <FooterLink to="/objetivos">Ver todos os objetivos</FooterLink>
            </>
          ),
        )
      ),
  },

  projects: {
    title: 'Projetos em andamento',
    icon: FolderKanban,
    module: 'projects',
    render: (ctx) =>
      ctx.demo ? (
        <ul className="space-y-4">
          {DEMO.projects.map((item) => (
            <li key={item.name}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="text-text">{item.name}</span>
                <span className="text-xs text-muted">{item.status}</span>
              </div>
              <ProgressBar value={item.progress} label={item.name} color={moduleColor('projects')} />
            </li>
          ))}
        </ul>
      ) : (
        real(ctx, () =>
          ctx.data.projectsTop.length === 0 ? (
            <Empty action={<Button variant="secondary" onClick={() => ctx.onCreate('project')}><Plus className="size-4" aria-hidden="true" />Novo projeto</Button>}>
              Seus projetos em andamento e o progresso de cada um aparecem aqui.
            </Empty>
          ) : (
            <>
              <ul className="space-y-4">
                {ctx.data.projectsTop.map(({ project, percent }) => (
                  <li key={project.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <span className="text-text">{project.name}</span>
                      <span className="text-sm tabular-nums text-muted">{percent}%</span>
                    </div>
                    <ProgressBar value={percent} label={project.name} color={moduleColor('projects')} />
                  </li>
                ))}
              </ul>
              <FooterLink to="/projetos">Ver todos os projetos</FooterLink>
            </>
          ),
        )
      ),
  },

  finance: {
    title: 'Resumo financeiro',
    icon: Wallet,
    module: 'finance',
    render: (ctx) => {
      const { demo } = ctx
      if (!demo) {
        return real(ctx, () => {
          const f = ctx.data.finance
          if (!f.hasTransactions) {
            return (
              <Empty action={<Button variant="secondary" onClick={() => ctx.onCreate('transaction')}><Plus className="size-4" aria-hidden="true" />Novo lançamento</Button>}>
                O saldo do mês, as receitas e as despesas são calculados a partir dos seus lançamentos.
              </Empty>
            )
          }
          return (
            <div className="flex flex-1 flex-col">
              <p className="text-sm text-muted">Saldo do mês</p>
              <p className={cn('font-serif text-3xl font-medium tabular-nums', f.balance < 0 ? 'text-danger' : 'text-text')}>{formatCents(f.balance)}</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                <div><dt className="text-muted">Receitas</dt><dd className="tabular-nums text-text">{formatCents(f.income)}</dd></div>
                <div><dt className="text-muted">Despesas</dt><dd className="tabular-nums text-text">{formatCents(f.expense)}</dd></div>
              </dl>
              <FooterLink to="/financas">Abrir finanças</FooterLink>
            </div>
          )
        })
      }
      const balance = DEMO.finance.income - DEMO.finance.expenses
      return (
        <div>
          <p className="text-sm text-muted">Saldo do mês</p>
          <p className="font-serif text-3xl font-medium tabular-nums text-text">{brl.format(balance)}</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
            <div>
              <dt className="text-muted">Receitas</dt>
              <dd className="tabular-nums text-text">{brl.format(DEMO.finance.income)}</dd>
            </div>
            <div>
              <dt className="text-muted">Despesas</dt>
              <dd className="tabular-nums text-text">{brl.format(DEMO.finance.expenses)}</dd>
            </div>
          </dl>
        </div>
      )
    },
  },

  'quick-create': {
    title: 'Acesso rápido',
    icon: Plus,
    render: ({ onCreate }) => (
      <div>
        <div className="flex flex-wrap gap-2">
          {QUICK_ENABLED.map(({ label, kind }) => (
            <button
              key={kind}
              type="button"
              onClick={() => onCreate(kind)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm text-text transition-colors hover:bg-surface-muted"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">Atalhos para criar registros sem sair do painel.</p>
      </div>
    ),
  },
}
