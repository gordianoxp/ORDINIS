import { describe, expect, it } from 'vitest'
import { fromZoned } from '@/lib/zoned'
import type { Habit } from '@/features/habits/types'
import type { Task } from '@/features/tasks/types'
import type { CalendarEvent } from '../types'
import { buildCalendarItems, expandEvent } from './calendarItems'
import { layoutOverlaps } from './dayLayout'

const TZ = 'America/Sao_Paulo'
const at = (date: string, hh: number, mm = 0) => fromZoned(date, hh * 60 + mm, TZ).toISOString()

const baseEvent: CalendarEvent = {
  id: 'e1', user_id: 'u', title: 'Reunião', description: '', location: '', starts_at: at('2026-11-20', 9), ends_at: at('2026-11-20', 10),
  all_day: false, recurrence: null, reminder_offset_minutes: null, deleted_at: null, created_at: '', updated_at: '',
}
const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({ ...baseEvent, ...over })

describe('expandEvent', () => {
  it('evento simples no seu dia, com horários no fuso do usuário', () => {
    const items = expandEvent(baseEvent, '2026-11-15', '2026-11-25', TZ)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ date: '2026-11-20', startMin: 540, endMin: 600, allDay: false })
  })
  it('fora do intervalo não aparece', () => {
    expect(expandEvent(baseEvent, '2026-12-01', '2026-12-31', TZ)).toHaveLength(0)
  })
  it('evento de vários dias gera um item por dia, com bordas cortadas', () => {
    const e = ev({ starts_at: at('2026-11-20', 22), ends_at: at('2026-11-22', 8) })
    const items = expandEvent(e, '2026-11-18', '2026-11-25', TZ)
    expect(items.map((i) => [i.date, i.startMin, i.endMin])).toEqual([
      ['2026-11-20', 1320, 1440],
      ['2026-11-21', 0, 1440],
      ['2026-11-22', 0, 480],
    ])
  })
  it('evento recorrente semanal aparece em cada semana', () => {
    const e = ev({ recurrence: { freq: 'weekly', interval: 1 } })
    const items = expandEvent(e, '2026-11-20', '2026-12-11', TZ)
    expect(items.map((i) => i.date)).toEqual(['2026-11-20', '2026-11-27', '2026-12-04', '2026-12-11'])
    expect(items.every((i) => i.recurring)).toBe(true)
  })
  it('recorrente não aparece antes da data inicial', () => {
    const e = ev({ recurrence: { freq: 'daily', interval: 1 } })
    expect(expandEvent(e, '2026-11-01', '2026-11-19', TZ)).toHaveLength(0)
  })
  it('evento de dia inteiro ocupa o dia todo', () => {
    const e = ev({ all_day: true, starts_at: at('2026-11-20', 0), ends_at: at('2026-11-20', 23, 59) })
    expect(expandEvent(e, '2026-11-20', '2026-11-20', TZ)[0]).toMatchObject({ allDay: true, startMin: 0, endMin: 1440 })
  })
})

describe('buildCalendarItems', () => {
  const task: Task = {
    id: 't1', user_id: 'u', title: 'Pagar conta', description: '', status: 'todo', priority: 'high', due_date: '2026-11-20', due_time: '08:30:00',
    category_id: null, recurrence: null, reminder_offset_minutes: null, goal_id: null, project_id: null, completed_at: null, deleted_at: null, created_at: '', updated_at: '',
  }
  const habit: Habit = {
    id: 'h1', user_id: 'u', name: 'Caminhada', description: '', frequency: 'daily', weekdays: [], weekly_target: null, daily_target: 1,
    unit: '', time_of_day: '18:30:00', goal_id: null, start_date: '2026-11-01', archived_at: null, deleted_at: null, created_at: '', updated_at: '',
  }

  it('reúne eventos, prazos e hábitos e ordena por horário', () => {
    const map = buildCalendarItems({
      from: '2026-11-20', to: '2026-11-20', timeZone: TZ, events: [baseEvent], tasks: [task, { ...task, id: 't2', status: 'done' }],
      habits: [habit], habitLogs: new Map([['h1', new Map([['2026-11-20', 1]])]]),
    })
    const items = map.get('2026-11-20') ?? []
    expect(items.map((i) => i.kind)).toEqual(['task', 'event', 'habit'])
    const h = items[2]
    expect(h?.kind === 'habit' && h.done).toBe(true)
  })
  it('hábito semanal flexível não vai para o calendário', () => {
    const map = buildCalendarItems({
      from: '2026-11-20', to: '2026-11-21', timeZone: TZ, events: [], tasks: [],
      habits: [{ ...habit, frequency: 'weekly', weekly_target: 3 }], habitLogs: new Map(),
    })
    expect(map.size).toBe(0)
  })
})

describe('layoutOverlaps', () => {
  it('itens que não se sobrepõem ficam em coluna única', () => {
    const out = layoutOverlaps([{ start: 0, end: 60 }, { start: 60, end: 120 }])
    expect(out.map((o) => [o.col, o.cols])).toEqual([[0, 1], [0, 1]])
  })
  it('itens sobrepostos dividem colunas', () => {
    const out = layoutOverlaps([{ start: 0, end: 120 }, { start: 30, end: 90 }, { start: 100, end: 150 }])
    expect(out.map((o) => [o.col, o.cols])).toEqual([[0, 2], [1, 2], [1, 2]])
  })
})
