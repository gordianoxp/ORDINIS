import { parseISO, type ISODate } from './dates'

/** Data e hora "de parede" (como aparecem no relógio) em um fuso horário. */
export type Zoned = { date: ISODate; minutes: number }

const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(timeZone: string) {
  let f = formatters.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formatters.set(timeZone, f)
  }
  return f
}

function parts(date: Date, timeZone: string) {
  const out: Record<string, number> = {}
  for (const p of formatter(timeZone).formatToParts(date)) {
    if (p.type !== 'literal') out[p.type] = Number(p.value)
  }
  return {
    y: out.year ?? 1970,
    m: out.month ?? 1,
    d: out.day ?? 1,
    hh: (out.hour ?? 0) % 24,
    mm: out.minute ?? 0,
    ss: out.second ?? 0,
  }
}

/** Instante → data e minutos do dia no fuso. */
export function toZoned(date: Date, timeZone: string): Zoned {
  const p = parts(date, timeZone)
  return {
    date: `${String(p.y).padStart(4, '0')}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`,
    minutes: p.hh * 60 + p.mm,
  }
}

function offsetMs(ts: number, timeZone: string): number {
  const p = parts(new Date(ts), timeZone)
  return Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss) - Math.floor(ts / 1000) * 1000
}

/** Data e hora "de parede" no fuso → instante (Date). Lida com horário de verão. */
export function fromZoned(date: ISODate, minutes: number, timeZone: string): Date {
  const { y, m, d } = parseISO(date)
  const guess = Date.UTC(y, m - 1, d, 0, minutes)
  const first = guess - offsetMs(guess, timeZone)
  return new Date(guess - offsetMs(first, timeZone))
}

export const todayIn = (timeZone: string, now: Date = new Date()): ISODate => toZoned(now, timeZone).date
