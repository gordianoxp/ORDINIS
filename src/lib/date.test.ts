import { describe, expect, it } from 'vitest'
import { formatLongDate, greetingFor, safeTimezone } from './date'

const SP = 'America/Sao_Paulo' // UTC-3

describe('greetingFor', () => {
  it('manhã', () => expect(greetingFor(new Date('2026-11-20T12:00:00Z'), SP)).toBe('Bom dia')) // 09h
  it('tarde', () => expect(greetingFor(new Date('2026-11-20T18:00:00Z'), SP)).toBe('Boa tarde')) // 15h
  it('noite', () => expect(greetingFor(new Date('2026-11-20T23:30:00Z'), SP)).toBe('Boa noite')) // 20h30
  it('madrugada', () => expect(greetingFor(new Date('2026-11-20T04:00:00Z'), SP)).toBe('Boa noite')) // 01h
  it('respeita o fuso informado', () => expect(greetingFor(new Date('2026-11-20T12:00:00Z'), 'UTC')).toBe('Boa tarde'))
})

describe('formatLongDate', () => {
  it('formata em português com a primeira letra maiúscula', () => {
    expect(formatLongDate(new Date('2026-11-20T15:00:00Z'), SP)).toBe('Sexta-feira, 20 de novembro de 2026')
  })
})

describe('safeTimezone', () => {
  it('mantém fuso válido', () => expect(safeTimezone('America/Bahia')).toBe('America/Bahia'))
  it('troca fuso inválido por São Paulo', () => expect(safeTimezone('Marte/Olympus')).toBe(SP))
  it('trata ausência', () => expect(safeTimezone(null)).toBe(SP))
})
