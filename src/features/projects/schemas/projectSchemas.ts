import { z } from 'zod'
import { isISODate } from '@/lib/dates'
import type { ProjectPayload } from '../services/projectsService'
import type { Project } from '../types'

const optionalDate = z.string().refine((v) => v === '' || isISODate(v), 'Data inválida.')

export const projectFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome ao projeto.').max(160, 'O nome deve ter no máximo 160 caracteres.'),
    description: z.string().max(5000, 'A descrição deve ter no máximo 5000 caracteres.'),
    status: z.enum(['planning', 'active', 'paused', 'done']),
    startDate: optionalDate,
    dueDate: optionalDate,
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.dueDate && v.dueDate < v.startDate) ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'O prazo deve ser depois do início.' })
  })

export type ProjectFormValues = z.infer<typeof projectFormSchema>

export const projectToForm = (p: Project | null, today: string): ProjectFormValues => ({
  name: p?.name ?? '',
  description: p?.description ?? '',
  status: p?.status ?? 'planning',
  startDate: p ? (p.start_date ?? '') : today,
  dueDate: p?.due_date ?? '',
})

export const formToProjectPayload = (v: ProjectFormValues, categoryId: string | null): ProjectPayload => ({
  name: v.name.trim(),
  description: v.description,
  status: v.status,
  category_id: categoryId,
  start_date: v.startDate || null,
  due_date: v.dueDate || null,
})
