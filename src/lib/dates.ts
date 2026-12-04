/**
 * Aritmética de datas de calendário sobre strings "AAAA-MM-DD".
 * Sem fuso horário: dia é dia. Tudo é calculado em UTC apenas para evitar horário de verão.
 */
export type ISODate = string
const DAY_MS = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')

export function parseISO(iso: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number)
  return { y: y ?? 1970, m: m ?? 1, d: d ?? 1 }
}

const toMs = (iso: ISODate) => {
  const { y, m, d } = parseISO(iso)
  return Date.UTC(y, m - 1, d)
}
const fromMs = (ms: number): ISODate => new Date(ms).toISOString().slice(0, 10)
const make = (y: number, m: number, d: number): ISODate => `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`

export const isISODate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value) && fromMs(toMs(value)) === value

export const addDays = (iso: ISODate, n: number): ISODate => fromMs(toMs(iso) + n * DAY_MS)
/** a − b, em dias. */
export const diffDays = (a: ISODate, b: ISODate): number => Math.round((toMs(a) - toMs(b)) / DAY_MS)
/** 0 = domingo … 6 = sábado */
export const weekday = (iso: ISODate): number => new Date(toMs(iso)).getUTCDay()
export const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate()

export function startOfWeek(iso: ISODate, weekStartsOn: 0 | 1): ISODate {
  return addDays(iso, -((weekday(iso) - weekStartsOn + 7) % 7))
}

export function weekDays(iso: ISODate, weekStartsOn: 0 | 1): ISODate[] {
  const start = startOfWeek(iso, weekStartsOn)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Soma meses mantendo o dia (ajustado ao último dia do mês quando não existir). */
export function addMonths(iso: ISODate, n: number): ISODate {
  const { y, m, d } = parseISO(iso)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = (total % 12 + 12) % 12 + 1
  return make(ny, nm, Math.min(d, daysInMonth(ny, nm)))
}

export const startOfMonth = (iso: ISODate): ISODate => `${iso.slice(0, 8)}01`
export function endOfMonth(iso: ISODate): ISODate {
  const { y, m } = parseISO(iso)
  return make(y, m, daysInMonth(y, m))
}

/** Semanas (linhas de 7 dias) que cobrem o mês da data informada. */
export function monthGrid(iso: ISODate, weekStartsOn: 0 | 1): ISODate[][] {
  const last = endOfMonth(iso)
  const weeks: ISODate[][] = []
  let cursor = startOfWeek(startOfMonth(iso), weekStartsOn)
  while (cursor <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)))
    cursor = addDays(cursor, 7)
  }
  return weeks
}

export const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
export const WEEKDAY_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const

/** Dias da semana na ordem de exibição conforme o início da semana escolhido. */
export const weekdayOrder = (weekStartsOn: 0 | 1): number[] =>
  Array.from({ length: 7 }, (_, i) => (i + weekStartsOn) % 7)

function fmt(iso: ISODate, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' }).format(new Date(toMs(iso)))
}
export const formatMonthYear = (iso: ISODate) => fmt(iso, { month: 'long', year: 'numeric' })
export const formatDayMonth = (iso: ISODate) => fmt(iso, { day: 'numeric', month: 'short' }).replace('.', '')
export const formatWeekdayLong = (iso: ISODate) => fmt(iso, { weekday: 'long' })
export const formatFullDate = (iso: ISODate) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })
export const formatNumericDate = (iso: ISODate) => fmt(iso, { day: '2-digit', month: '2-digit', year: 'numeric' })

/** Minutos desde 00:00 → "HH:MM". */
export const formatTime = (minutes: number): string => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`
/** "HH:MM" (ou "HH:MM:SS") → minutos desde 00:00. */
export function parseTime(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}
