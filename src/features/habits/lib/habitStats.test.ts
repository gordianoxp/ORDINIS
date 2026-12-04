import { describe, expect, it } from 'vitest'
import { cellState, describeFrequency, habitStats, isPendingToday, weekProgress } from './habitStats'
import type { Habit, LogMap } from '../types'

const base: Habit = {
  id: 'h', user_id: 'u', name: 'Ler', description: '', frequency: 'daily', weekdays: [], weekly_target: null,
  daily_target: 1, unit: '', time_of_day: null, goal_id: null, start_date: '2026-10-01', archived_at: null, deleted_at: null,
  created_at: '', updated_at: '',
}
const habit = (over: Partial<Habit> = {}): Habit => ({ ...base, ...over })
const logs = (...dates: string[]): LogMap => new Map(dates.map((d) => [d, 1]))
const TODAY = '2026-11-20' // sexta-feira

describe('isPendingToday', () => {
  it('diário pendente até ser registrado', () => {
    expect(isPendingToday(habit(), logs(), TODAY, 0)).toBe(true)
    expect(isPendingToday(habit(), logs(TODAY), TODAY, 0)).toBe(false)
  })
  it('dias específicos só cobram nos dias marcados', () => {
    const monWed = habit({ frequency: 'weekdays', weekdays: [1, 3] })
    expect(isPendingToday(monWed, logs(), TODAY, 0)).toBe(false) // sexta
    expect(isPendingToday(monWed, logs(), '2026-11-18', 0)).toBe(true) // quarta
  })
  it('semanal para de cobrar quando a meta da semana é atingida', () => {
    const weekly = habit({ frequency: 'weekly', weekly_target: 2 })
    expect(isPendingToday(weekly, logs('2026-11-16'), TODAY, 0)).toBe(true)
    expect(isPendingToday(weekly, logs('2026-11-16', '2026-11-17'), TODAY, 0)).toBe(false)
  })
  it('arquivado e ainda não iniciado não aparecem', () => {
    expect(isPendingToday(habit({ archived_at: '2026-11-01T00:00:00Z' }), logs(), TODAY, 0)).toBe(false)
    expect(isPendingToday(habit({ start_date: '2026-12-01' }), logs(), TODAY, 0)).toBe(false)
  })
  it('meta diária maior que 1 exige a quantidade', () => {
    const water = habit({ daily_target: 8 })
    expect(isPendingToday(water, new Map([[TODAY, 5]]), TODAY, 0)).toBe(true)
    expect(isPendingToday(water, new Map([[TODAY, 8]]), TODAY, 0)).toBe(false)
  })
})

describe('weekProgress / habitStats', () => {
  it('conta a semana corrente conforme o início da semana', () => {
    const l = logs('2026-11-15', '2026-11-16', TODAY) // dom, seg, sex
    expect(weekProgress(habit(), l, TODAY, 0).done).toBe(3)
    expect(weekProgress(habit(), l, TODAY, 1).done).toBe(2) // semana começa na segunda: 15/11 fica de fora
  })
  it('consistência dos últimos 30 dias (diário)', () => {
    const days = Array.from({ length: 15 }, (_, i) => `2026-11-${String(20 - i).padStart(2, '0')}`)
    const stats = habitStats(habit(), logs(...days), TODAY, 0)
    expect(stats.rate).toBe(50)
    expect(stats.monthDone).toBe(15)
  })
  it('sem dias previstos ainda não há percentual', () => {
    expect(habitStats(habit({ start_date: '2026-12-01' }), logs(), TODAY, 0).rate).toBeNull()
  })
  it('semanal usa as 4 semanas completas anteriores', () => {
    const weekly = habit({ frequency: 'weekly', weekly_target: 2 })
    // semanas (dom–sáb) anteriores: 8–14/11, 1–7/11, 25–31/10, 18–24/10
    const l = logs('2026-11-09', '2026-11-10', '2026-11-02', '2026-10-27', '2026-10-28', '2026-10-20')
    const stats = habitStats(weekly, l, TODAY, 0)
    expect(stats.rate).toBe(Math.round(((2 + 1 + 2 + 1) / 8) * 100))
  })
})

describe('cellState / describeFrequency', () => {
  it('estados do calendário de consistência', () => {
    const h = habit({ daily_target: 2 })
    const l: LogMap = new Map([['2026-11-18', 2], ['2026-11-19', 1]])
    expect(cellState(h, l, '2026-11-18', TODAY)).toBe('done')
    expect(cellState(h, l, '2026-11-19', TODAY)).toBe('partial')
    expect(cellState(h, l, '2026-11-17', TODAY)).toBe('open')
    expect(cellState(h, l, '2026-11-25', TODAY)).toBe('future')
    expect(cellState(h, l, '2026-09-01', TODAY)).toBe('before')
  })
  it('descreve a frequência', () => {
    expect(describeFrequency(habit())).toBe('Todos os dias')
    expect(describeFrequency(habit({ frequency: 'weekdays', weekdays: [3, 1] }))).toBe('seg, qua')
    expect(describeFrequency(habit({ frequency: 'weekly', weekly_target: 3, daily_target: 8, unit: 'copos' }))).toBe('3× por semana · meta: 8 copos por dia')
  })
})
