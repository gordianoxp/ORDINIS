import { describe, expect, it } from 'vitest'
import { addDays, addMonths, diffDays, formatTime, isISODate, monthGrid, parseTime, startOfWeek, weekday } from './dates'
import { fromZoned, toZoned, todayIn } from './zoned'

describe('dates', () => {
  it('soma dias atravessando mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('diffDays', () => expect(diffDays('2026-11-20', '2026-11-13')).toBe(7))
  it('dia da semana (20/11/2026 é sexta)', () => expect(weekday('2026-11-20')).toBe(5))
  it('início da semana', () => {
    expect(startOfWeek('2026-11-20', 0)).toBe('2026-11-15')
    expect(startOfWeek('2026-11-20', 1)).toBe('2026-11-16')
    expect(startOfWeek('2026-11-15', 1)).toBe('2026-11-09')
  })
  it('addMonths ajusta o dia ao fim do mês', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-01-31', 2)).toBe('2026-03-31')
    expect(addMonths('2026-11-15', -11)).toBe('2025-12-15')
  })
  it('grade do mês começa e termina em semanas completas', () => {
    const grid = monthGrid('2026-11-20', 0)
    expect(grid[0]?.[0]).toBe('2026-11-01')
    expect(grid.every((w) => w.length === 7)).toBe(true)
    expect((grid.at(-1)?.at(-1) ?? '') >= '2026-11-30').toBe(true)
  })
  it('valida datas', () => {
    expect(isISODate('2026-02-30')).toBe(false)
    expect(isISODate('2026-02-28')).toBe(true)
  })
  it('horas', () => {
    expect(formatTime(545)).toBe('09:05')
    expect(parseTime('14:30:00')).toBe(870)
  })
})

describe('zoned', () => {
  const SP = 'America/Sao_Paulo'
  it('converte horário de parede em instante e volta', () => {
    const d = fromZoned('2026-11-20', 9 * 60, SP)
    expect(d.toISOString()).toBe('2026-11-20T12:00:00.000Z')
    expect(toZoned(d, SP)).toEqual({ date: '2026-11-20', minutes: 540 })
  })
  it('respeita horário de verão', () => {
    const NY = 'America/New_York'
    expect(fromZoned('2026-07-01', 9 * 60, NY).toISOString()).toBe('2026-07-01T13:00:00.000Z')
    expect(fromZoned('2026-01-15', 9 * 60, NY).toISOString()).toBe('2026-01-15T14:00:00.000Z')
  })
  it('a data muda conforme o fuso', () => {
    const instant = new Date('2026-11-21T02:00:00Z')
    expect(toZoned(instant, SP)).toEqual({ date: '2026-11-20', minutes: 23 * 60 })
    expect(todayIn('UTC', instant)).toBe('2026-11-21')
  })
  it('aceita minutos além de 24h (dia seguinte)', () => {
    expect(fromZoned('2026-11-20', 24 * 60 + 30, SP).toISOString()).toBe('2026-11-21T03:30:00.000Z')
  })
})
