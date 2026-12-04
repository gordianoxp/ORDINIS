import { z } from 'zod'

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe seu nome.').max(120, 'O nome deve ter no máximo 120 caracteres.'),
})

export const preferencesFormSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']),
  timezone: z.string().min(1, 'Escolha um fuso horário.').max(64),
  weekStartsOn: z.enum(['0', '1']),
})

export type ProfileFormValues = z.infer<typeof profileFormSchema>
export type PreferencesFormValues = z.infer<typeof preferencesFormSchema>

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** Retorna uma mensagem de erro se o arquivo não for aceito, ou null se estiver ok. */
export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
    return 'Use uma imagem JPG, PNG ou WebP.'
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return 'A imagem deve ter no máximo 2 MB.'
  }
  return null
}
