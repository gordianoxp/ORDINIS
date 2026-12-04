import { z } from 'zod'
import { addDays, addMonths, diffDays, isISODate, parseISO, startOfWeek, weekday, WEEKDAY_SHORT, type ISODate } from './dates'

export const recurrenceSchema = z.object({
  freq: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  interval: z.number().int().min(1).max(99),
  /** Só para "weekly": dias da semana (0 = domingo). Vazio = o dia da data inicial. */
  weekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  /** Última data possível (inclusive). */
  until: z.string().refine(isISODate).optional(),
})

export type Recurrence = z.infer<typeof recurrenceSchema>

export function parseRecurrence(raw: unknown): Recurrence | null {
  if (raw == null) return null
  const parsed = recurrenceSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

const MONDAY = 1

/**
 * Datas da série entre `from` e `to` (inclusive), a partir da data inicial `anchor`.
 * `limit` protege contra séries muito longas.
 */
export function occurrencesBetween(
  anchor: ISODate,
  rule: Recurrence,
  from: ISODate,
  to: ISODate,
  limit = 500,
): ISODate[] {
  const end = rule.until && rule.until < to ? rule.until : to
  if (end < from || end < anchor) return []
  const out: ISODate[] = []
  const push = (date: ISODate) => {
    if (date >= from && date >= anchor && date <= end) out.push(date)
  }

  if (rule.freq === 'daily') {
    const k0 = Math.max(0, Math.ceil(diffDays(from, anchor) / rule.interval))
    for (let k = k0; out.length < limit; k++) {
      const date = addDays(anchor, k * rule.interval)
      if (date > end) break
      push(date)
    }
  } else if (rule.freq === 'weekly') {
    const days = rule.weekdays?.length ? rule.weekdays : [weekday(anchor)]
    const anchorWeek = startOfWeek(anchor, MONDAY)
    const first = from > anchor ? from : anchor
    for (let date = first; date <= end && out.length < limit; date = addDays(date, 1)) {
      const weeksApart = Math.floor(diffDays(startOfWeek(date, MONDAY), anchorWeek) / 7)
      if (days.includes(weekday(date)) && weeksApart % rule.interval === 0) out.push(date)
    }
  } else {
    const step = rule.freq === 'monthly' ? rule.interval : rule.interval * 12
    const a = parseISO(anchor)
    const f = parseISO(from)
    const monthsApart = (f.y * 12 + f.m) - (a.y * 12 + a.m)
    const k0 = Math.max(0, Math.floor(monthsApart / step) - 1)
    for (let k = k0; out.length < limit; k++) {
      const date = addMonths(anchor, k * step)
      if (date > end) break
      push(date)
    }
  }
  return out
}

/** Próxima data da série depois de `current` (usada ao concluir uma tarefa recorrente). */
export function nextOccurrence(current: ISODate, rule: Recurrence): ISODate | null {
  const horizon = addDays(current, 366 * 2 + rule.interval * 366)
  const [next] = occurrencesBetween(current, rule, addDays(current, 1), horizon, 1)
  return next ?? null
}

export function describeRecurrence(rule: Recurrence): string {
  const n = rule.interval
  let text: string
  switch (rule.freq) {
    case 'daily':
      text = n === 1 ? 'Todos os dias' : `A cada ${n} dias`
      break
    case 'weekly': {
      const days = rule.weekdays?.length ? [...rule.weekdays].sort((a, b) => a - b).map((d) => WEEKDAY_SHORT[d]).join(', ') : ''
      text = (n === 1 ? 'Toda semana' : `A cada ${n} semanas`) + (days ? ` (${days})` : '')
      break
    }
    case 'monthly':
      text = n === 1 ? 'Todo mês' : `A cada ${n} meses`
      break
    default:
      text = n === 1 ? 'Todo ano' : `A cada ${n} anos`
  }
  if (rule.until) {
    const { y, m, d } = parseISO(rule.until)
    text += ` até ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
  }
  return text
}
