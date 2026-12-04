import { isISODate } from './dates'
import { parseRecurrence, type Recurrence } from './recurrence'

/** Estado do formulário de repetição (campos de texto/número, antes da validação). */
export type RecurrenceDraft = {
  freq: 'none' | Recurrence['freq']
  interval: number
  weekdays: number[]
  until: string
}

export const NO_RECURRENCE: RecurrenceDraft = { freq: 'none', interval: 1, weekdays: [], until: '' }

export function draftToRecurrence(draft: RecurrenceDraft): Recurrence | null {
  if (draft.freq === 'none') return null
  const rule: Recurrence = { freq: draft.freq, interval: Math.max(1, Math.min(99, Math.round(draft.interval) || 1)) }
  if (draft.freq === 'weekly' && draft.weekdays.length > 0) rule.weekdays = [...new Set(draft.weekdays)].sort((a, b) => a - b)
  if (draft.until && isISODate(draft.until)) rule.until = draft.until
  return rule
}

export function recurrenceToDraft(raw: unknown): RecurrenceDraft {
  const rule = parseRecurrence(raw)
  if (!rule) return { ...NO_RECURRENCE }
  return { freq: rule.freq, interval: rule.interval, weekdays: rule.weekdays ?? [], until: rule.until ?? '' }
}
