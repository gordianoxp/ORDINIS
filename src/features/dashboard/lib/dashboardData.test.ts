import { describe, expect, it } from 'vitest'
import { fromZoned } from '@/lib/zoned'
import type { CalendarEvent } from '@/features/calendar/types'
import type { Habit } from '@/features/habits/types'
import type { Task } from '@/features/tasks/types'
import { computeDashboard, summarizeDay, type DashboardInput } from './dashboardData'

const TZ = 'America/Sao_Paulo'
const TODAY = '2026-11-20'
const task = (over: Partial<Task>): Task => ({
  id: 'x', user_id: 'u', title: 'T', description: '', status: 'todo', priority: 'medium', due_date: null, due_time: null,
  category_id: null, recurrence: null, reminder_offset_minutes: null, goal_id: null, project_id: null, completed_at: null, deleted_at: null, created_at: '', updated_at: '', ...over,
})
const event = (id: string, date: string, startH: number, endH: number): CalendarEvent => ({
  id, user_id: 'u', title: id, description: '', location: '', starts_at: fromZoned(date, startH * 60, TZ).toISOString(),
  ends_at: fromZoned(date, endH * 60, TZ).toISOString(), all_day: false, recurrence: null, reminder_offset_minutes: null,
  deleted_at: null, created_at: '', updated_at: '',
})
const habit = (over: Partial<Habit>): Habit => ({
  id: 'h', user_id: 'u', name: 'H', description: '', frequency: 'daily', weekdays: [], weekly_target: null, daily_target: 1, unit: '',
  time_of_day: null, goal_id: null, start_date: '2026-10-01', archived_at: null, deleted_at: null, created_at: '', updated_at: '', ...over,
})
const input = (over: Partial<DashboardInput>): DashboardInput => ({
  today: TODAY, nowMinutes: 12 * 60, timeZone: TZ, weekStartsOn: 0, tasks: [], events: [], habits: [], habitLogs: new Map(), ...over,
})

describe('computeDashboard', () => {
  it('ordena tarefas por urgência: atrasada, hoje, próximas, alta prioridade', () => {
    const data = computeDashboard(input({
      tasks: [
        task({ id: 'later', due_date: '2026-12-30' }),
        task({ id: 'high', priority: 'high' }),
        task({ id: 'week', due_date: '2026-11-23' }),
        task({ id: 'today', due_date: TODAY }),
        task({ id: 'late', due_date: '2026-11-10' }),
        task({ id: 'done', status: 'done', due_date: TODAY }),
      ],
    }))
    expect(data.topTasks.map((t) => t.id)).toEqual(['late', 'today', 'week', 'high', 'later'])
    expect(data.overdue.map((t) => t.id)).toEqual(['late'])
    expect(data.tasksToday.map((t) => t.id)).toEqual(['today'])
  })

  it('próximos compromissos ignoram os que já terminaram hoje', () => {
    const data = computeDashboard(input({
      events: [event('passou', TODAY, 8, 9), event('agora', TODAY, 11, 13), event('depois', TODAY, 15, 16), event('amanha', '2026-11-21', 9, 10)],
    }))
    expect(data.upcomingEvents.map((i) => i.event.id)).toEqual(['agora', 'depois', 'amanha'])
    expect(data.eventsToday).toBe(3)
  })

  it('hábitos: concluídos e pendentes de hoje', () => {
    const data = computeDashboard(input({
      habits: [habit({ id: 'a' }), habit({ id: 'b' }), habit({ id: 'c', archived_at: '2026-11-01T00:00:00Z' })],
      habitLogs: new Map([['a', new Map([[TODAY, 1]])]]),
    }))
    expect(data.habitsToday).toHaveLength(2)
    expect(data.habitsDone).toBe(1)
    expect(data.pendingHabits.map((h) => h.id)).toEqual(['b'])
  })
})

describe('objetivos e projetos no painel', () => {
  it('lista objetivos ativos por prazo e projetos em andamento com progresso calculado', () => {
    const goal = (id: string, status: 'active' | 'done', due: string | null) => ({ id, user_id: 'u', name: id, description: '', category_id: null, start_date: null, due_date: due, progress: 30, notes: '', status, deleted_at: null, created_at: '', updated_at: '' })
    const project = (id: string, status: 'active' | 'planning') => ({ id, user_id: 'u', name: id, description: '', cover_path: null, status, category_id: null, start_date: null, due_date: null, deleted_at: null, created_at: '', updated_at: '' })
    const data = computeDashboard(input({
      goals: [goal('tarde', 'active', '2027-01-01'), goal('cedo', 'active', '2026-12-01'), goal('feito', 'done', null)],
      projects: [project('p1', 'active'), project('p2', 'planning')],
      stages: [{ id: 's1', user_id: 'u', project_id: 'p1', title: 'a', done: true, position: 0, created_at: '' }, { id: 's2', user_id: 'u', project_id: 'p1', title: 'b', done: false, position: 1, created_at: '' }],
    }))
    expect(data.goalsTop.map((g) => g.goal.id)).toEqual(['cedo', 'tarde'])
    expect(data.goalsTop[0]?.percent).toBe(30)
    expect(data.projectsTop.map((p) => [p.project.id, p.percent])).toEqual([['p1', 50]])
  })
})

describe('summarizeDay', () => {
  it('dia livre', () => expect(summarizeDay(computeDashboard(input({})))).toBe('Seu dia está livre.'))
  it('resume com singular e plural e avisa atrasadas', () => {
    const data = computeDashboard(input({
      tasks: [task({ id: '1', due_date: TODAY }), task({ id: '2', due_date: TODAY }), task({ id: '3', due_date: '2026-11-01' })],
      events: [event('e', TODAY, 15, 16)],
      habits: [habit({})],
    }))
    expect(summarizeDay(data)).toBe('Hoje você tem 1 compromisso, 2 tarefas e 1 hábito pendente. Há 1 tarefa atrasada.')
  })
})
