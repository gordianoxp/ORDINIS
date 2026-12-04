import { z } from 'zod'
import { isISODate } from '@/lib/dates'
import type { Goal } from '../types'
import type { GoalPayload } from '../services/goalsService'

const optionalDate = z.string().refine((v) => v === '' || isISODate(v), 'Data inválida.')

export const goalFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome ao objetivo.').max(160, 'O nome deve ter no máximo 160 caracteres.'),
    description: z.string().max(5000, 'A descrição deve ter no máximo 5000 caracteres.'),
    startDate: optionalDate,
    dueDate: optionalDate,
    progress: z.number({ error: 'Informe um número.' }).int().min(0).max(100),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.dueDate && v.dueDate < v.startDate) ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'O prazo deve ser depois do início.' })
  })

export type GoalFormValues = z.infer<typeof goalFormSchema>

export const goalToForm = (goal: Goal | null, today: string): GoalFormValues => ({
  name: goal?.name ?? '',
  description: goal?.description ?? '',
  startDate: goal ? (goal.start_date ?? '') : today,
  dueDate: goal?.due_date ?? '',
  progress: goal?.progress ?? 0,
})

export const formToGoalPayload = (v: GoalFormValues, categoryId: string | null, notes: string): GoalPayload => ({
  name: v.name.trim(),
  description: v.description,
  category_id: categoryId,
  start_date: v.startDate || null,
  due_date: v.dueDate || null,
  progress: v.progress,
  notes,
})
