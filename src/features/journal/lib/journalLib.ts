import { formatFullDate, formatMonthYear, type ISODate } from '@/lib/dates'
import { normalize } from '@/features/tasks/lib/taskFilters'
import type { JournalEntry } from '../types'

export function filterEntries(entries: JournalEntry[], query: string, tag: string | null): JournalEntry[] {
  const q = normalize(query.trim())
  return entries.filter((e) => (!tag || e.tags.includes(tag)) && (!q || normalize(`${e.title} ${e.body} ${e.tags.join(' ')}`).includes(q)))
}

/** Mais recentes primeiro. */
export const sortEntries = (entries: JournalEntry[]): JournalEntry[] =>
  [...entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at))

export function groupByMonth(entries: JournalEntry[]): { month: string; entries: JournalEntry[] }[] {
  const groups: { month: string; entries: JournalEntry[] }[] = []
  for (const entry of sortEntries(entries)) {
    const month = entry.entry_date.slice(0, 7)
    const last = groups.at(-1)
    if (last?.month === month) last.entries.push(entry)
    else groups.push({ month, entries: [entry] })
  }
  return groups
}

export const allTags = (entries: JournalEntry[]): string[] => [...new Set(entries.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR'))

export const excerpt = (body: string, max = 220): string => {
  const flat = body.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat
}

/** Dias (AAAA-MM-DD) que têm registros. */
export const daysWithEntries = (entries: JournalEntry[]): Set<ISODate> => new Set(entries.map((e) => e.entry_date))

export function toMarkdown(entries: JournalEntry[]): string {
  const parts = ['# Diário — Ordinis', '']
  let month = ''
  for (const entry of [...entries].sort((a, b) => a.entry_date.localeCompare(b.entry_date))) {
    const m = entry.entry_date.slice(0, 7)
    if (m !== month) {
      month = m
      parts.push(`## ${formatMonthYear(`${m}-01`)}`, '')
    }
    parts.push(`### ${formatFullDate(entry.entry_date)}${entry.title ? ` — ${entry.title}` : ''}`)
    if (entry.tags.length) parts.push(`Etiquetas: ${entry.tags.map((t) => `#${t}`).join(' ')}`)
    parts.push('', entry.body.trim(), '')
  }
  return parts.join('\n')
}

export const toJson = (entries: JournalEntry[]): string =>
  JSON.stringify(
    entries.map(({ id, title, body, entry_date, tags, created_at, updated_at }) => ({ id, title, body, entry_date, tags, created_at, updated_at })),
    null,
    2,
  )

export function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
