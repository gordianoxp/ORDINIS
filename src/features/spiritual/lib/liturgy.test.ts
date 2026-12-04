import { describe, expect, it } from 'vitest'
import { adventStart, easterDate, liturgicalDay, monthDays, type FixedFeast } from './liturgy'

const feasts: FixedFeast[] = [
  { month: 12, day: 8, name: 'Imaculada Conceição da Bem-aventurada Virgem Maria', rank: 'I', color: 'white' },
  { month: 2, day: 2, name: 'Purificação da Bem-aventurada Virgem Maria', rank: 'II', color: 'white' },
  { month: 11, day: 1, name: 'Todos os Santos', rank: 'I', color: 'white' },
  { month: 9, day: 15, name: 'Nossa Senhora das Dores', rank: 'III', color: 'white' },
]

describe('calendário litúrgico de 1962', () => {
  it('calcula a Páscoa e o Advento', () => {
    expect(easterDate(2024)).toBe('2024-03-31')
    expect(easterDate(2025)).toBe('2025-04-20')
    expect(easterDate(2026)).toBe('2026-04-05')
    expect(easterDate(2027)).toBe('2027-03-28')
    expect(adventStart(2026)).toBe('2026-11-29')
    expect(adventStart(2023)).toBe('2023-12-03')
  })
  it('classifica os dias maiores do ano', () => {
    const cases: Array<[string, RegExp, string, string]> = [
      ['2026-02-18', /Cinzas/, 'I', 'violet'],
      ['2026-04-03', /Sexta-feira da Paixão/, 'I', 'black'],
      ['2026-04-05', /Páscoa/, 'I', 'white'],
      ['2026-05-14', /Ascensão/, 'I', 'white'],
      ['2026-05-24', /Pentecostes/, 'I', 'red'],
      ['2026-10-25', /Cristo Rei/, 'I', 'white'],
      ['2026-03-15', /4º Domingo da Quaresma/, 'I', 'rose'],
      ['2026-12-13', /3º Domingo do Advento/, 'I', 'rose'],
    ]
    for (const [date, title, rank, color] of cases) {
      const day = liturgicalDay(date, feasts)
      expect(day.title).toMatch(title)
      expect(day.rank).toBe(rank)
      expect(day.color).toBe(color)
    }
  })
  it('identifica as Têmporas (II classe)', () => {
    for (const date of ['2026-02-25', '2026-05-27', '2026-09-23', '2026-12-16']) {
      expect(liturgicalDay(date, feasts).title).toMatch(/Têmporas/)
    }
  })
  it('aplica precedência entre festa e domingo', () => {
    const immaculate = liturgicalDay('2024-12-08', feasts) // domingo do Advento
    expect(immaculate.title).toMatch(/Imaculada/)
    expect(immaculate.commemorations.some((c) => /Advento/.test(c))).toBe(true)
    expect(liturgicalDay('2025-02-02', feasts).title).toMatch(/Purificação/)
    expect(liturgicalDay('2026-11-01', feasts).title).toMatch(/Todos os Santos/)
    expect(liturgicalDay('2026-09-15', feasts).title).toMatch(/Dores/)
  })
  it('sempre devolve título, classe e cor para todos os dias', () => {
    for (const year of [2024, 2026, 2038]) {
      for (let m = 1; m <= 12; m++) {
        for (const day of monthDays(`${year}-${String(m).padStart(2, '0')}`, feasts)) {
          expect(day.title && day.color && day.rank).toBeTruthy()
        }
      }
    }
  })
  it('o último domingo antes do Advento é o 24º depois de Pentecostes', () => {
    expect(liturgicalDay('2026-11-22', feasts).title).toMatch(/24º/)
  })
})
