import { z } from 'zod'
import { isISODate, type ISODate } from '@/lib/dates'
import type { Habit } from '../types'

const num = (message: string) => z.number({ error: message })

export const habitFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome ao hábito.').max(120, 'O nome deve ter no máximo 120 caracteres.'),
    description: z.string().max(1000, 'A descrição deve ter no máximo 1000 caracteres.'),
    frequency: z.enum(['daily', 'weekdays', 'weekly']),
    weekdays: z.array(z.number().int().min(0).max(6)),
    weeklyTarget: num('Informe um número.').int('Use um número inteiro.').min(1, 'Mínimo 1.').max(7, 'Máximo 7.'),
    dailyTarget: num('Informe um número.').int('Use um número inteiro.').min(1, 'Mínimo 1.').max(1000, 'Máximo 1000.'),
    unit: z.string().trim().max(20, 'Use até 20 caracteres.'),
    timeOfDay: z.string().refine((v) => v === '' || /^\d{2}:\d{2}$/.test(v), 'Hora inválida.'),
    startDate: z.string().refine(isISODate, 'Data inválida.'),
  })
  .superRefine((v, ctx) => {
    if (v.frequency === 'weekdays' && v.weekdays.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['weekdays'], message: 'Escolha ao menos um dia da semana.' })
    }
  })

export type HabitFormValues = z.infer<typeof habitFormSchema>

export function habitToForm(habit: Habit | null, today: ISODate): HabitFormValues {
  return {
    name: habit?.name ?? '',
    description: habit?.description ?? '',
    frequency: habit?.frequency ?? 'daily',
    weekdays: habit?.weekdays ?? [],
    weeklyTarget: habit?.weekly_target ?? 3,
    dailyTarget: habit?.daily_target ?? 1,
    unit: habit?.unit ?? '',
    timeOfDay: habit?.time_of_day ? habit.time_of_day.slice(0, 5) : '',
    startDate: habit?.start_date ?? today,
  }
}

export function formToHabitPayload(v: HabitFormValues) {
  return {
    name: v.name.trim(),
    description: v.description,
    frequency: v.frequency,
    weekdays: v.frequency === 'weekdays' ? [...new Set(v.weekdays)].sort((a, b) => a - b) : [],
    weekly_target: v.frequency === 'weekly' ? v.weeklyTarget : null,
    daily_target: v.dailyTarget,
    unit: v.unit.trim(),
    time_of_day: v.timeOfDay || null,
    start_date: v.startDate,
  }
}
