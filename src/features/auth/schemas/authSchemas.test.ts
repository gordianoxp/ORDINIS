import { describe, expect, it } from 'vitest'
import {
  loginSchema,
  passwordSchema,
  registerSchema,
  resetPasswordSchema,
} from './authSchemas'

describe('passwordSchema', () => {
  it('aceita senha válida', () => {
    expect(passwordSchema.safeParse('abcdefg1').success).toBe(true)
  })
  it('rejeita senha curta', () => {
    expect(passwordSchema.safeParse('abc1').success).toBe(false)
  })
  it('exige letra e número', () => {
    expect(passwordSchema.safeParse('12345678').success).toBe(false)
    expect(passwordSchema.safeParse('abcdefgh').success).toBe(false)
  })
  it('rejeita senha acima de 72 caracteres', () => {
    expect(passwordSchema.safeParse('a1'.repeat(40)).success).toBe(false)
  })
})

describe('loginSchema', () => {
  it('valida e-mail e remove espaços', () => {
    const result = loginSchema.safeParse({ email: '  pessoa@exemplo.com ', password: 'x' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.email).toBe('pessoa@exemplo.com')
  })
  it('rejeita e-mail inválido', () => {
    expect(loginSchema.safeParse({ email: 'sem-arroba', password: 'x' }).success).toBe(false)
  })
})

describe('registerSchema', () => {
  const base = { fullName: 'Maria Silva', email: 'maria@exemplo.com', password: 'abcdefg1' }
  it('aceita cadastro consistente', () => {
    expect(registerSchema.safeParse({ ...base, confirmPassword: 'abcdefg1' }).success).toBe(true)
  })
  it('rejeita confirmação diferente', () => {
    const result = registerSchema.safeParse({ ...base, confirmPassword: 'outra1234' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(['confirmPassword'])
  })
})

describe('resetPasswordSchema', () => {
  it('exige confirmação igual', () => {
    expect(resetPasswordSchema.safeParse({ password: 'abcdefg1', confirmPassword: 'abcdefg2' }).success).toBe(false)
  })
})
