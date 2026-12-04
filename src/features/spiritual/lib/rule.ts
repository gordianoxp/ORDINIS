
import { addDays, diffDays, startOfWeek, weekday, type ISODate } from '../../../lib/dates'

export const KIND_LABEL = {
  prayer: 'Oração',
  mass: 'Santa Missa',
  reading: 'Leitura espiritual',
  devotion: 'Devoção',
  penance: 'Prática penitencial',
  exam: 'Exame de consciência',
  other: 'Outra prática',
} as const

export type RuleItemLike = {
  id: string
  kind: keyof typeof KIND_LABEL
  frequency: 'daily' | 'weekdays' | 'weekly' | 'monthly'
  weekdays: number[]
  active: boolean
  time_of_day: string | null
  sort_order: number
  title: string
}

export type RuleLogLike = {
  item_id: string
  logged_on: ISODate
}

export const FREQUENCY_LABEL = {
  daily: 'Todos os dias',
  weekdays: 'Em dias da semana',
  weekly: 'Uma vez por semana',
  monthly: 'Uma vez por mês',
} as const

const SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function frequencyText(item: Pick<RuleItemLike, 'frequency' | 'weekdays'>): string {
  if (item.frequency === 'weekdays') {
    return [...item.weekdays]
      .sort((a, b) => a - b)
      .map((d) => SHORT[d])
      .join(', ')
  }

  return FREQUENCY_LABEL[item.frequency]
}

/** Previsto para o dia? (diário ou dias da semana). Semanal/mensal são flexíveis. */
export function isScheduledOn(item: RuleItemLike, date: ISODate): boolean {
  if (!item.active) return false
  if (item.frequency === 'daily') return true
  if (item.frequency === 'weekdays') return item.weekdays.includes(weekday(date))
  return false
}

/** Início do período corrente (semana ou mês) para itens flexíveis. */
function periodStart(
  item: Pick<RuleItemLike, 'frequency'>,
  date: ISODate,
  weekStartsOn: 0 | 1,
): ISODate {
  return item.frequency === 'monthly'
    ? (`${date.slice(0, 8)}01` as ISODate)
    : startOfWeek(date, weekStartsOn)
}

export type TodayEntry = {
  item: RuleItemLike
  /** 'scheduled' = previsto hoje; 'flexible' = semanal/mensal ainda sem registro no período. */
  mode: 'scheduled' | 'flexible'
  done: boolean
}

/** Itens da regra relevantes para hoje, em ordem de horário e depois da ordem escolhida. */
export function todayEntries(
  items: RuleItemLike[],
  logs: RuleLogLike[],
  date: ISODate,
  weekStartsOn: 0 | 1,
): TodayEntry[] {
  const doneToday = new Set(
    logs.filter((l) => l.logged_on === date).map((l) => l.item_id),
  )

  const entries: TodayEntry[] = []

  for (const item of items) {
    if (!item.active) continue

    if (item.frequency === 'daily' || item.frequency === 'weekdays') {
      if (isScheduledOn(item, date)) {
        entries.push({
          item,
          mode: 'scheduled',
          done: doneToday.has(item.id),
        })
      }
      continue
    }

    const start = periodStart(item, date, weekStartsOn)

    const doneInPeriod = logs.some(
      (l) => l.item_id === item.id && l.logged_on >= start && l.logged_on <= date,
    )

    entries.push({
      item,
      mode: 'flexible',
      done: doneToday.has(item.id) || doneInPeriod,
    })
  }

  return entries.sort((a, b) => {
    const ta = a.item.time_of_day ?? '99:99'
    const tb = b.item.time_of_day ?? '99:99'

    return ta === tb
      ? a.item.sort_order - b.item.sort_order ||
          a.item.title.localeCompare(b.item.title)
      : ta.localeCompare(tb)
  })
}

/** Registros de um item nos últimos `days` dias (apenas contagem simples, sem pontuação). */
export function countRecent(
  logs: RuleLogLike[],
  itemId: string,
  today: ISODate,
  days = 30,
): number {
  return logs.filter(
    (l) =>
      l.item_id === itemId &&
      diffDays(today, l.logged_on) >= 0 &&
      diffDays(today, l.logged_on) < days,
  ).length
}

export const addDay = addDays
