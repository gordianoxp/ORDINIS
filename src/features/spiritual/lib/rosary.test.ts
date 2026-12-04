import { describe, expect, it } from 'vitest'
import { buildRosarySequence, mysterySetForWeekday, setsForScheme, weekdaysForSet, MYSTERY_SETS } from '../content/rosary'

describe('Rosário', () => {
  it('esquema tradicional não usa Luminosos e cobre a semana', () => {
    const sets = new Set(Array.from({ length: 7 }, (_, d) => mysterySetForWeekday(d, 'traditional')))
    expect(sets.has('luminous')).toBe(false)
    expect(setsForScheme('traditional')).toEqual(['joyful', 'sorrowful', 'glorious'])
    expect(mysterySetForWeekday(1, 'traditional')).toBe('joyful')
    expect(mysterySetForWeekday(2, 'traditional')).toBe('sorrowful')
    expect(mysterySetForWeekday(3, 'traditional')).toBe('glorious')
    expect(mysterySetForWeekday(4, 'traditional')).toBe('joyful')
    expect(mysterySetForWeekday(5, 'traditional')).toBe('sorrowful')
    expect(mysterySetForWeekday(6, 'traditional')).toBe('glorious')
    expect(mysterySetForWeekday(0, 'traditional')).toBe('glorious')
  })
  it('esquema de 2002 inclui os Luminosos na quinta-feira', () => {
    expect(mysterySetForWeekday(4, 'with_luminous')).toBe('luminous')
    expect(mysterySetForWeekday(6, 'with_luminous')).toBe('joyful')
    expect(weekdaysForSet('luminous', 'traditional')).toEqual([])
  })
  it('cada conjunto tem cinco mistérios e a sequência tem 5 dezenas', () => {
    for (const set of Object.values(MYSTERY_SETS)) expect(set.mysteries).toHaveLength(5)
    const seq = buildRosarySequence('sorrowful')
    expect(seq.filter((s) => s.kind === 'announce')).toHaveLength(5)
    const aves = seq.filter((s) => s.prayerSlug === 'ave-maria').reduce((n, s) => n + s.count, 0)
    expect(aves).toBe(53)
    expect(seq[seq.length - 1]?.prayerSlug).toBe('salve-rainha')
  })
})
