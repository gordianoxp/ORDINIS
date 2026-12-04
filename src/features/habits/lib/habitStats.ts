import { addDays, endOfMonth, startOfMonth, startOfWeek, weekday, WEEKDAY_SHORT, type ISODate } from '@/lib/dates'
import type { Habit, HabitLog, LogMap } from '../types'

export const isDoneValue = (habit: Habit, value: number): boolean => value >= habit.daily_target
export const isActive = (habit: Habit): boolean => !habit.archived_at && !habit.deleted_at

export function buildLogMaps(logs: HabitLog[]): Map<string, LogMap> {
  const maps = new Map<string, LogMap>()
  for (const log of logs) {
    const map = maps.get(log.habit_id) ?? new Map<string, number>()
    map.set(log.log_date, log.value)
    maps.set(log.habit_id, map)
  }
  return maps
}

/** O hábito "cai" nesse dia? Hábitos semanais (N vezes por semana) são flexíveis: qualquer dia vale. */
export function isScheduledOn(habit: Habit, date: ISODate): boolean {
  if (date < habit.start_date) return false
  if (habit.frequency === 'weekdays') return habit.weekdays.includes(weekday(date))
  return true
}

/** Aparece no calendário só se tiver horário e dia fixo (diário ou dias específicos). */
export const showsOnCalendar = (habit: Habit, date: ISODate): boolean =>
  isActive(habit) && habit.frequency !== 'weekly' && !!habit.time_of_day && isScheduledOn(habit, date)

export function weeklyTarget(habit: Habit): number {
  if (habit.frequency === 'weekly') return habit.weekly_target ?? 1
  if (habit.frequency === 'weekdays') return habit.weekdays.length
  return 7
}

export function weekProgress(habit: Habit, logs: LogMap, today: ISODate, weekStartsOn: 0 | 1): { done: number; target: number } {
  const start = startOfWeek(today, weekStartsOn)
  let done = 0
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i)
    if (date >= habit.start_date && isDoneValue(habit, logs.get(date) ?? 0)) done++
  }
  return { done, target: weeklyTarget(habit) }
}

/** Entra na lista "hoje" (inclusive os já concluídos)? */
export function appearsToday(habit: Habit, today: ISODate): boolean {
  return isActive(habit) && isScheduledOn(habit, today)
}

/** Ainda falta fazer hoje? Semanais deixam de ser cobrados depois de atingida a meta da semana. */
export function isPendingToday(habit: Habit, logs: LogMap, today: ISODate, weekStartsOn: 0 | 1): boolean {
  if (!appearsToday(habit, today)) return false
  if (isDoneValue(habit, logs.get(today) ?? 0)) return false
  if (habit.frequency === 'weekly') {
    const { done, target } = weekProgress(habit, logs, today, weekStartsOn)
    return done < target
  }
  return true
}

export type HabitStats = {
  /** Descrição da janela usada em "rate" */
  rateLabel: string
  /** 0–100, ou null quando ainda não há dados */
  rate: number | null
  weekDone: number
  weekTarget: number
  monthDone: number
}

/**
 * Estatísticas sem competição: consistência recente e totais.
 * Diários/dias específicos: % dos dias previstos nos últimos 30 dias.
 * Semanais: % da meta nas últimas 4 semanas completas.
 */
export function habitStats(habit: Habit, logs: LogMap, today: ISODate, weekStartsOn: 0 | 1): HabitStats {
  const { done: weekDone, target: weekTarget } = weekProgress(habit, logs, today, weekStartsOn)

  let monthDone = 0
  for (let date = startOfMonth(today); date <= today; date = addDays(date, 1)) {
    if (date >= habit.start_date && isDoneValue(habit, logs.get(date) ?? 0)) monthDone++
  }

  if (habit.frequency === 'weekly') {
    const thisWeek = startOfWeek(today, weekStartsOn)
    let achieved = 0
    let expected = 0
    for (let w = 1; w <= 4; w++) {
      const weekStart = addDays(thisWeek, -7 * w)
      if (addDays(weekStart, 6) < habit.start_date) continue
      let count = 0
      for (let i = 0; i < 7; i++) {
        const date = addDays(weekStart, i)
        if (date >= habit.start_date && isDoneValue(habit, logs.get(date) ?? 0)) count++
      }
      const target = weeklyTarget(habit)
      achieved += Math.min(count, target)
      expected += target
    }
    return { rateLabel: 'Últimas 4 semanas', rate: expected ? Math.round((achieved / expected) * 100) : null, weekDone, weekTarget, monthDone }
  }

  let scheduled = 0
  let done = 0
  for (let i = 0; i < 30; i++) {
    const date = addDays(today, -i)
    if (!isScheduledOn(habit, date)) continue
    scheduled++
    if (isDoneValue(habit, logs.get(date) ?? 0)) done++
  }
  return { rateLabel: 'Últimos 30 dias', rate: scheduled ? Math.round((done / scheduled) * 100) : null, weekDone, weekTarget, monthDone }
}

export type CellState = 'done' | 'partial' | 'open' | 'rest' | 'future' | 'before'

/** Estado de um dia no calendário de consistência. "open" e "rest" são neutros: sem culpa. */
export function cellState(habit: Habit, logs: LogMap, date: ISODate, today: ISODate): CellState {
  if (date < habit.start_date) return 'before'
  if (date > today) return 'future'
  const value = logs.get(date) ?? 0
  if (isDoneValue(habit, value)) return 'done'
  if (value > 0) return 'partial'
  return isScheduledOn(habit, date) && habit.frequency !== 'weekly' ? 'open' : 'rest'
}

export function describeFrequency(habit: Habit): string {
  let text: string
  if (habit.frequency === 'daily') text = 'Todos os dias'
  else if (habit.frequency === 'weekdays') {
    text = [...habit.weekdays].sort((a, b) => a - b).map((d) => WEEKDAY_SHORT[d]).join(', ')
  } else text = `${habit.weekly_target ?? 1}× por semana`
  if (habit.daily_target > 1 || habit.unit) {
    text += ` · meta: ${habit.daily_target}${habit.unit ? ` ${habit.unit}` : '×'} por dia`
  }
  return text
}

export const monthRange = (iso: ISODate) => ({ from: startOfMonth(iso), to: endOfMonth(iso) })
