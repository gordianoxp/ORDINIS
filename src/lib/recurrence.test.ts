import { describe, expect, it } from 'vitest'
import { describeRecurrence, nextOccurrence, occurrencesBetween, parseRecurrence, type Recurrence } from './recurrence'

const daily = (interval = 1, until?: string): Recurrence => ({ freq: 'daily', interval, until })

describe('occurrencesBetween', () => {
  it('diária', () => {
    expect(occurrencesBetween('2026-11-20', daily(), '2026-11-20', '2026-11-23')).toEqual([
      '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23',
    ])
  })
  it('diária a cada 3 dias, janela deslocada', () => {
    expect(occurrencesBetween('2026-11-01', daily(3), '2026-11-10', '2026-11-20')).toEqual([
      '2026-11-10', '2026-11-13', '2026-11-16', '2026-11-19',
    ])
  })
  it('respeita "até"', () => {
    expect(occurrencesBetween('2026-11-20', daily(1, '2026-11-21'), '2026-11-20', '2026-11-30')).toEqual([
      '2026-11-20', '2026-11-21',
    ])
  })
  it('semanal em dias específicos (seg e qua)', () => {
    const rule: Recurrence = { freq: 'weekly', interval: 1, weekdays: [1, 3] }
    expect(occurrencesBetween('2026-11-16', rule, '2026-11-16', '2026-11-25')).toEqual([
      '2026-11-16', '2026-11-18', '2026-11-23', '2026-11-25',
    ])
  })
  it('semanal quinzenal', () => {
    const rule: Recurrence = { freq: 'weekly', interval: 2 }
    expect(occurrencesBetween('2026-11-20', rule, '2026-11-20', '2026-12-31')).toEqual([
      '2026-11-20', '2026-12-04', '2026-12-18',
    ])
  })
  it('mensal ajusta fim de mês sem acumular erro', () => {
    const rule: Recurrence = { freq: 'monthly', interval: 1 }
    expect(occurrencesBetween('2026-01-31', rule, '2026-01-01', '2026-04-30')).toEqual([
      '2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30',
    ])
  })
  it('anual (29/02)', () => {
    const rule: Recurrence = { freq: 'yearly', interval: 1 }
    expect(occurrencesBetween('2028-02-29', rule, '2028-01-01', '2030-12-31')).toEqual([
      '2028-02-29', '2029-02-28', '2030-02-28',
    ])
  })
  it('janela antes do início não gera nada', () => {
    expect(occurrencesBetween('2026-11-20', daily(), '2026-11-01', '2026-11-10')).toEqual([])
  })
})

describe('nextOccurrence', () => {
  it('diária', () => expect(nextOccurrence('2026-11-20', daily())).toBe('2026-11-21'))
  it('semanal', () => {
    expect(nextOccurrence('2026-11-20', { freq: 'weekly', interval: 1 })).toBe('2026-11-27')
    expect(nextOccurrence('2026-11-16', { freq: 'weekly', interval: 1, weekdays: [1, 3] })).toBe('2026-11-18')
  })
  it('mensal e anual', () => {
    expect(nextOccurrence('2026-01-31', { freq: 'monthly', interval: 1 })).toBe('2026-02-28')
    expect(nextOccurrence('2026-11-20', { freq: 'yearly', interval: 1 })).toBe('2027-11-20')
  })
  it('termina quando passa de "até"', () => {
    expect(nextOccurrence('2026-11-20', daily(1, '2026-11-20'))).toBeNull()
  })
})

describe('parseRecurrence / describeRecurrence', () => {
  it('rejeita lixo e aceita regra válida', () => {
    expect(parseRecurrence({ freq: 'hourly' })).toBeNull()
    expect(parseRecurrence(null)).toBeNull()
    expect(parseRecurrence({ freq: 'daily', interval: 2 })).toEqual({ freq: 'daily', interval: 2 })
  })
  it('descreve em português', () => {
    expect(describeRecurrence(daily())).toBe('Todos os dias')
    expect(describeRecurrence({ freq: 'weekly', interval: 2, weekdays: [3, 1] })).toBe('A cada 2 semanas (seg, qua)')
    expect(describeRecurrence({ freq: 'monthly', interval: 1, until: '2026-12-31' })).toBe('Todo mês até 31/12/2026')
  })
})
