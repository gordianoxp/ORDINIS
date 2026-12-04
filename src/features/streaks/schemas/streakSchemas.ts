import { z } from 'zod'
import { STREAK_COLORS } from '@/components/ui/ColorDot'
import { isISODate, type ISODate } from '@/lib/dates'
import type { Streak, StreakFrequency } from '../types'

export const GOAL_PRESETS = [7, 15, 30, 50, 100, 365] as const

export const streakFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome à constância.').max(80, 'O nome deve ter no máximo 80 caracteres.'),
    description: z.string().max(500, 'A descrição deve ter no máximo 500 caracteres.'),
    emoji: z.string().trim().min(1, 'Escolha um emoji.').max(16, 'Use um emoji curto.'),
    color: z.enum(STREAK_COLORS),
    startDate: z.string().refine(isISODate, 'Data inválida.'),
    /** "none", um valor pronto (7, 15…) ou "custom" */
    goalChoice: z.string(),
    goalCustom: z.string(),
    frequency: z.enum(['daily', 'weekdays']),
    weekdays: z.array(z.number().int().min(0).max(6)),
    /** só usado ao editar a frequência */
    effectiveFrom: z.string().refine(isISODate, 'Data inválida.'),
  })
  .superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
    if (v.frequency === 'weekdays' && v.weekdays.length === 0) add('weekdays', 'Escolha ao menos um dia da semana.')
    if (v.goalChoice === 'custom') {
      const n = Number(v.goalCustom)
      if (!Number.isInteger(n) || n < 1 || n > 3650) add('goalCustom', 'Informe um número de 1 a 3650.')
    }
    if (isISODate(v.effectiveFrom) && isISODate(v.startDate) && v.effectiveFrom < v.startDate) {
      add('effectiveFrom', 'A vigência não pode ser anterior ao início.')
    }
  })

export type StreakFormValues = z.infer<typeof streakFormSchema>

export type StreakPayload = {
  name: string
  description: string
  emoji: string
  color: Streak['color']
  start_date: string
  goal_days: number | null
}

export function goalFromForm(v: Pick<StreakFormValues, 'goalChoice' | 'goalCustom'>): number | null {
  if (v.goalChoice === 'none') return null
  return v.goalChoice === 'custom' ? Number(v.goalCustom) : Number(v.goalChoice)
}

export function formToStreakPayload(v: StreakFormValues): StreakPayload {
  return {
    name: v.name.trim(),
    description: v.description,
    emoji: v.emoji.trim(),
    color: v.color,
    start_date: v.startDate,
    goal_days: goalFromForm(v),
  }
}

export function streakToForm(
  streak: Streak | null,
  current: { frequency: StreakFrequency; weekdays: number[] } | null,
  today: ISODate,
  preset?: Partial<StreakFormValues>,
): StreakFormValues {
  const goal = streak?.goal_days ?? null
  const isPreset = goal !== null && (GOAL_PRESETS as readonly number[]).includes(goal)
  return {
    name: streak?.name ?? '',
    description: streak?.description ?? '',
    emoji: streak?.emoji ?? '🔥',
    color: streak?.color ?? 'orange',
    startDate: streak?.start_date ?? today,
    goalChoice: goal === null ? 'none' : isPreset ? String(goal) : 'custom',
    goalCustom: goal !== null && !isPreset ? String(goal) : '',
    frequency: current?.frequency ?? 'daily',
    weekdays: current?.weekdays ?? [],
    effectiveFrom: today,
    ...preset,
  }
}
