
import { describe, expect, it } from 'vitest'
import { nextCurrentPage, pagesPerDayNeeded, progressPercent } from './reading'
import { isScheduledOn, todayEntries, type RuleItemLike } from './rule'

const book = {
  status: 'reading' as const,
  total_pages: 200,
  current_page: 50,
  goal_date: '2026-12-08',
  goal_per_day: null,
}

describe('leituras', () => {
  it('calcula progresso e ritmo', () => {
    expect(progressPercent(book)).toBe(25)
    expect(progressPercent({ ...book, total_pages: null })).toBeNull()
    expect(pagesPerDayNeeded(book, '2026-11-28')).toBe(14)
    expect(progressPercent({ ...book, status: 'done' })).toBe(100)
  })

  it('a página atual nunca regride nem passa do total', () => {
    expect(nextCurrentPage(book, 80, 0)).toBe(80)
    expect(nextCurrentPage(book, 10, 0)).toBe(50)
    expect(nextCurrentPage(book, null, 30)).toBe(80)
    expect(nextCurrentPage(book, 999, 0)).toBe(200)
  })
})

const item = (over: Partial<RuleItemLike>): RuleItemLike => ({
  id: 'a',
  kind: 'prayer',
  frequency: 'daily',
  weekdays: [],
  active: true,
  time_of_day: null,
  sort_order: 0,
  title: 'X',
  ...over,
})

describe('regra de vida', () => {
  it('respeita a frequência', () => {
    expect(isScheduledOn(item({}), '2026-11-28')).toBe(true)
    expect(isScheduledOn(item({ frequency: 'weekdays', weekdays: [6] }), '2026-11-28')).toBe(true)
    expect(isScheduledOn(item({ frequency: 'weekdays', weekdays: [1] }), '2026-11-28')).toBe(false)
    expect(isScheduledOn(item({ active: false }), '2026-11-28')).toBe(false)
  })

  it('itens semanais ficam cumpridos se houve registro na semana', () => {
    const weekly = item({ id: 'w', frequency: 'weekly' })
    const entries = todayEntries(
      [weekly],
      [{ item_id: 'w', logged_on: '2026-11-24' }],
      '2026-11-28',
      0,
    )

    expect(entries[0]?.done).toBe(true)
    expect(todayEntries([weekly], [], '2026-11-28', 0)[0]?.done).toBe(false)
  })
})
