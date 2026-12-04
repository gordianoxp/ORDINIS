import { addDays, diffDays, type ISODate } from '@/lib/dates'
import { buildCalendarItems } from '@/features/calendar/lib/calendarItems'
import type { CalendarEvent, EventItem } from '@/features/calendar/types'
import { appearsToday, isActive, isDoneValue, isPendingToday } from '@/features/habits/lib/habitStats'
import type { Habit, LogMap } from '@/features/habits/types'
import { PRIORITY_RANK, type Task } from '@/features/tasks/types'
import { progressFor as goalProgressFor } from '@/features/goals/hooks/useGoals'
import type { Goal, Milestone } from '@/features/goals/types'
import { projectProgressFor } from '@/features/projects/hooks/useProjects'
import type { Project, ProjectStage } from '@/features/projects/types'
import { summarize, type Summary } from '@/features/finance/lib/financeStats'
import type { Transaction } from '@/features/finance/types'
import { statsOf, type StreakItem } from '@/features/streaks/hooks/useStreaks'
import type { StreakStats } from '@/features/streaks/lib/streakLogic'

export type DashboardInput = {
  today: ISODate
  nowMinutes: number
  timeZone: string
  weekStartsOn: 0 | 1
  tasks: Task[]
  events: CalendarEvent[]
  habits: Habit[]
  habitLogs: Map<string, LogMap>
  streakItems?: StreakItem[]
  goals?: Goal[]
  milestones?: Milestone[]
  projects?: Project[]
  stages?: ProjectStage[]
  transactions?: Transaction[]
}

export type StreakToday = { item: StreakItem; stats: StreakStats }

export type GoalToday = { goal: Goal; percent: number }
export type ProjectToday = { project: Project; percent: number }

export type DashboardData = {
  today: ISODate
  eventsToday: number
  tasksToday: Task[]
  overdue: Task[]
  topTasks: Task[]
  upcomingEvents: EventItem[]
  habitsToday: Habit[]
  habitsDone: number
  pendingHabits: Habit[]
  habitLogs: Map<string, LogMap>
  /** constâncias ativas que ainda não foram concluídas hoje (e fazem parte da frequência) */
  streaksPending: StreakToday[]
  streaksActive: number
  goalsTop: GoalToday[]
  projectsTop: ProjectToday[]
  /** resumo (em centavos) do mês atual; hasTransactions=false enquanto não há nenhum lançamento */
  finance: Summary & { hasTransactions: boolean }
}

const TOP_TASKS = 5
const UPCOMING_EVENTS = 5
const EVENT_HORIZON_DAYS = 7

/** Quanto menor, mais urgente: atrasada, hoje, próximos 7 dias, alta prioridade, demais. */
function urgency(task: Task, today: ISODate): number {
  if (task.due_date) {
    const diff = diffDays(task.due_date, today)
    if (diff < 0) return 0
    if (diff === 0) return 1
    if (diff <= 7) return 2
  }
  return task.priority === 'high' ? 3 : 4
}

export function computeDashboard(input: DashboardInput): DashboardData {
  const { today, nowMinutes, timeZone, weekStartsOn, habitLogs } = input
  const open = input.tasks.filter((t) => t.status !== 'done')

  const overdue = open.filter((t) => t.due_date && t.due_date < today)
  const tasksToday = open.filter((t) => t.due_date === today)
  const topTasks = [...open]
    .sort(
      (a, b) =>
        urgency(a, today) - urgency(b, today) ||
        (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
        (a.due_time ?? '99:99').localeCompare(b.due_time ?? '99:99') ||
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
    )
    .slice(0, TOP_TASKS)

  const byDay = buildCalendarItems({
    from: today,
    to: addDays(today, EVENT_HORIZON_DAYS),
    timeZone,
    events: input.events,
    tasks: [],
    habits: [],
    habitLogs,
  })
  const eventItems = [...byDay.values()].flat().filter((i): i is EventItem => i.kind === 'event')
  const eventsToday = eventItems.filter((i) => i.date === today).length
  const upcomingEvents = eventItems
    .filter((i) => i.date > today || i.allDay || i.endMin > nowMinutes)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.allDay ? -1 : a.startMin) - (b.allDay ? -1 : b.startMin))
    .slice(0, UPCOMING_EVENTS)

  const activeHabits = input.habits.filter(isActive)
  const habitsToday = activeHabits.filter((h) => appearsToday(h, today))
  const habitsDone = habitsToday.filter((h) => isDoneValue(h, habitLogs.get(h.id)?.get(today) ?? 0)).length
  const pendingHabits = activeHabits.filter((h) => isPendingToday(h, habitLogs.get(h.id) ?? new Map(), today, weekStartsOn))

  const activeStreaks = (input.streakItems ?? []).filter((i) => !i.streak.archived_at && i.streak.start_date <= today)
  const streaksPending = activeStreaks
    .map((item) => ({ item, stats: statsOf(item, today) }))
    .filter(({ stats }) => stats.todayRequired && !stats.doneToday)

  const goalsTop = (input.goals ?? [])
    .filter((g) => g.status === 'active')
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
    .slice(0, 4)
    .map((goal) => ({ goal, percent: goalProgressFor(goal, input.milestones ?? [], input.tasks).percent }))
  const projectsTop = (input.projects ?? [])
    .filter((p) => p.status === 'active')
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
    .slice(0, 4)
    .map((project) => ({ project, percent: projectProgressFor(project, input.stages ?? [], input.tasks).percent }))

  return {
    today, eventsToday, tasksToday, overdue, topTasks, upcomingEvents, habitsToday, habitsDone, pendingHabits, habitLogs,
    streaksPending, streaksActive: activeStreaks.length, goalsTop, projectsTop,
    finance: { ...summarize(input.transactions ?? [], today.slice(0, 7)), hasTransactions: (input.transactions ?? []).length > 0 },
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`
}

/** Frase do topo do painel, sempre com dados reais. */
export function summarizeDay(data: DashboardData): string {
  const parts: string[] = []
  if (data.eventsToday > 0) parts.push(plural(data.eventsToday, 'compromisso', 'compromissos'))
  if (data.tasksToday.length > 0) parts.push(plural(data.tasksToday.length, 'tarefa', 'tarefas'))
  if (data.pendingHabits.length > 0) parts.push(plural(data.pendingHabits.length, 'hábito pendente', 'hábitos pendentes'))

  if (data.streaksPending.length > 0) parts.push(plural(data.streaksPending.length, 'constância para concluir', 'constâncias para concluir'))

  let text = parts.length > 0 ? `Hoje você tem ${joinList(parts)}.` : 'Seu dia está livre.'
  if (data.overdue.length > 0) {
    text += ` ${data.overdue.length === 1 ? 'Há 1 tarefa atrasada' : `Há ${data.overdue.length} tarefas atrasadas`}.`
  }
  return text
}
