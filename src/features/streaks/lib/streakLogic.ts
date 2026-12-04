import { addDays, diffDays, weekday, type ISODate } from '@/lib/dates'

/** Marcos de sequência que geram conquista. */
export const MILESTONES = [7, 15, 30, 50, 100, 365] as const

/** Versão da frequência, válida a partir de uma data (o passado nunca é reescrito). */
export type Schedule = { effective_from: ISODate; frequency: 'daily' | 'weekdays'; weekdays: number[] }

export const sortSchedules = (schedules: Schedule[]): Schedule[] =>
  [...schedules].sort((a, b) => a.effective_from.localeCompare(b.effective_from))

/** Frequência vigente em um dia (lista já ordenada). Antes da primeira versão, vale a primeira. */
export function scheduleFor(date: ISODate, schedules: Schedule[]): Schedule | null {
  let found: Schedule | null = null
  for (const schedule of schedules) {
    if (schedule.effective_from <= date) found = schedule
    else break
  }
  return found ?? schedules[0] ?? null
}

/** O dia faz parte da frequência configurada? */
export function isRequired(date: ISODate, schedules: Schedule[]): boolean {
  const schedule = scheduleFor(date, schedules)
  if (!schedule) return true
  return schedule.frequency === 'daily' || schedule.weekdays.includes(weekday(date))
}

export type DayState = 'done' | 'missed' | 'rest' | 'pending' | 'future' | 'before'

type DayContext = { today: ISODate; start: ISODate; schedules: Schedule[]; done: ReadonlySet<ISODate> }

export function dayState(date: ISODate, { today, start, schedules, done }: DayContext): DayState {
  if (date < start) return 'before'
  if (date > today) return 'future'
  if (done.has(date)) return 'done'
  if (!isRequired(date, schedules)) return 'rest'
  return date === today ? 'pending' : 'missed'
}

/** Só dias entre o início e hoje podem ser registrados (retroativos permitidos dentro disso). */
export function checkInProblem(date: ISODate, today: ISODate, start: ISODate): string | null {
  if (date < start) return 'Não é possível registrar antes da data de início.'
  if (date > today) return 'Não é possível registrar dias futuros.'
  return null
}

export type StreakStats = {
  current: number
  best: number
  totalDone: number
  requiredElapsed: number
  doneRequired: number
  /** % dos dias previstos que foram cumpridos (null se ainda não há dias previstos) */
  percent: number | null
  lastDone: ISODate | null
  doneToday: boolean
  todayRequired: boolean
  /** progresso em relação à meta (dias concluídos / meta), 0–100, ou null sem meta */
  goalProgress: number | null
  nextMilestone: number | null
  /** marcos já alcançados em algum momento do histórico */
  achieved: number[]
}

type StatsInput = { start: ISODate; today: ISODate; schedules: Schedule[]; checkins: Iterable<ISODate>; goalDays: number | null }

/**
 * Recalcula tudo a partir do histórico:
 *  - sequência = dias previstos cumpridos em seguida; faltar a um dia previsto zera;
 *  - dias fora da frequência não interrompem nem somam à sequência (mas contam no total);
 *  - o dia de hoje, se previsto e ainda não feito, não interrompe (ainda dá tempo).
 */
export function computeStats({ start, today, schedules, checkins, goalDays }: StatsInput): StreakStats {
  const sorted = sortSchedules(schedules)
  const done = new Set<ISODate>()
  for (const date of checkins) if (date >= start && date <= today) done.add(date)

  let run = 0
  let best = 0
  let requiredElapsed = 0
  let doneRequired = 0
  const days = Math.max(0, diffDays(today, start))

  for (let i = 0; start <= today && i <= days; i++) {
    const date = addDays(start, i)
    const required = isRequired(date, sorted)
    const isDone = done.has(date)
    if (required) {
      if (isDone) {
        run++
        doneRequired++
        requiredElapsed++
      } else if (date === today) {
        // pendente: ainda não interrompe e não entra no percentual
      } else {
        run = 0
        requiredElapsed++
      }
    }
    if (run > best) best = run
  }

  const lastDone = done.size > 0 ? [...done].sort().at(-1) ?? null : null
  const totalDone = done.size
  return {
    current: run,
    best,
    totalDone,
    requiredElapsed,
    doneRequired,
    percent: requiredElapsed > 0 ? Math.round((doneRequired / requiredElapsed) * 100) : null,
    lastDone,
    doneToday: done.has(today),
    todayRequired: start <= today && isRequired(today, sorted),
    goalProgress: goalDays ? Math.min(100, Math.round((totalDone / goalDays) * 100)) : null,
    nextMilestone: MILESTONES.find((m) => m > run) ?? null,
    achieved: MILESTONES.filter((m) => m <= best),
  }
}

/** Marcos atingidos ao passar de uma sequência para outra. */
export const milestonesReached = (before: number, after: number): number[] => MILESTONES.filter((m) => before < m && m <= after)
