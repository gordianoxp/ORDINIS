import { describe, expect, it } from 'vitest'
import { allTags, daysWithEntries, excerpt, filterEntries, groupByMonth, toJson, toMarkdown } from './journalLib'
import type { JournalEntry } from '../types'

const e = (id: string, entry_date: string, over: Partial<JournalEntry> = {}): JournalEntry => ({
  id, user_id: 'u', title: '', body: '', entry_date, tags: [], deleted_at: null, created_at: `${entry_date}T10:00:00Z`, updated_at: '', ...over,
})
const entries = [
  e('1', '2026-10-05', { title: 'Viagem', body: 'Fomos à praia', tags: ['família'] }),
  e('2', '2026-11-02', { body: 'Dia de estudo e café', tags: ['estudo'] }),
  e('3', '2026-11-20', { title: 'Reflexão', body: 'Ação e gratidão', tags: ['estudo', 'família'] }),
]

describe('diário', () => {
  it('busca ignora acentos e maiúsculas, em título, texto e etiquetas', () => {
    expect(filterEntries(entries, 'acao', null).map((x) => x.id)).toEqual(['3'])
    expect(filterEntries(entries, 'FAMILIA', null).map((x) => x.id)).toEqual(['1', '3'])
    expect(filterEntries(entries, '', 'estudo').map((x) => x.id)).toEqual(['2', '3'])
  })
  it('agrupa por mês, do mais recente ao mais antigo', () => {
    const groups = groupByMonth(entries)
    expect(groups.map((g) => g.month)).toEqual(['2026-11', '2026-10'])
    expect(groups[0]?.entries.map((x) => x.id)).toEqual(['3', '2'])
  })
  it('etiquetas únicas e dias com registro', () => {
    expect(allTags(entries)).toEqual(['estudo', 'família'])
    expect([...daysWithEntries(entries)]).toContain('2026-11-02')
  })
  it('resumo corta textos longos', () => {
    expect(excerpt('a'.repeat(300), 50)).toHaveLength(51)
    expect(excerpt('  curto  texto ')).toBe('curto texto')
  })
  it('exporta em Markdown (cronológico) e JSON sem dados internos', () => {
    const md = toMarkdown(entries)
    expect(md.indexOf('Viagem')).toBeLessThan(md.indexOf('Reflexão'))
    expect(md).toContain('Etiquetas: #estudo #família')
    const json = JSON.parse(toJson(entries)) as Record<string, unknown>[]
    expect(json[0]).not.toHaveProperty('user_id')
    expect(json).toHaveLength(3)
  })
})
