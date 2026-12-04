import { describe, expect, it } from 'vitest'
import { preferencesFormSchema, profileFormSchema, validateAvatarFile } from './profileSchemas'

describe('profileFormSchema', () => {
  it('exige nome com ao menos 2 caracteres', () => {
    expect(profileFormSchema.safeParse({ fullName: 'A' }).success).toBe(false)
    expect(profileFormSchema.safeParse({ fullName: ' Ana ' }).success).toBe(true)
  })
})

describe('preferencesFormSchema', () => {
  it('aceita tema e início de semana válidos', () => {
    expect(preferencesFormSchema.safeParse({ theme: 'dark', timezone: 'America/Bahia', weekStartsOn: '1' }).success).toBe(true)
  })
  it('rejeita tema desconhecido', () => {
    expect(preferencesFormSchema.safeParse({ theme: 'neon', timezone: 'America/Bahia', weekStartsOn: '0' }).success).toBe(false)
  })
})

describe('validateAvatarFile', () => {
  it('aceita imagem pequena em formato permitido', () => {
    expect(validateAvatarFile({ type: 'image/png', size: 1000 })).toBeNull()
  })
  it('rejeita formato não permitido', () => {
    expect(validateAvatarFile({ type: 'image/gif', size: 1000 })).not.toBeNull()
  })
  it('rejeita arquivo acima de 2 MB', () => {
    expect(validateAvatarFile({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).not.toBeNull()
  })
})
