import { z } from 'zod'
import { CATEGORY_COLORS } from '@/components/ui/ColorDot'
import { isISODate } from '@/lib/dates'
import { draftToRecurrence, NO_RECURRENCE, recurrenceToDraft } from '@/lib/recurrenceDraft'
import { reminderToValue, valueToReminder } from '@/features/reminders/options'
import type { Json } from '@/types/database.types'
import type { Task, TaskPayload } from '../types'

export const recurrenceDraftSchema = z.object({
  freq: z.enum(['none', 'daily', 'weekly', 'monthly', 'yearly']),
  interval: z.number().int('Use um número inteiro.').min(1, 'Mínimo 1.').max(99, 'Máximo 99.'),
  weekdays: z.array(z.number().int().min(0).max(6)),
  until: z.string().refine((v) => v === '' || isISODate(v), 'Data inválida.'),
})

export const taskFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Dê um título à tarefa.').max(200, 'O título deve ter no máximo 200 caracteres.'),
    description: z.string().max(5000, 'A descrição deve ter no máximo 5000 caracteres.'),
    status: z.enum(['todo', 'doing', 'done']),
    priority: z.enum(['low', 'medium', 'high']),
    dueDate: z.string().refine((v) => v === '' || isISODate(v), 'Data inválida.'),
    dueTime: z.string().refine((v) => v === '' || /^\d{2}:\d{2}$/.test(v), 'Hora inválida.'),
    /** "none", "new" (criar categoria abaixo) ou o id de uma categoria existente */
    categoryId: z.string(),
    /** "none" ou o id do objetivo / projeto */
    goalId: z.string(),
    projectId: z.string(),
    newCategoryName: z.string().trim().max(60, 'O nome deve ter no máximo 60 caracteres.'),
    newCategoryColor: z.enum(CATEGORY_COLORS),
    tags: z.array(z.string()),
    recurrence: recurrenceDraftSchema,
    reminder: z.string(),
  })
  .superRefine((v, ctx) => {
    const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
    if (v.dueTime && !v.dueDate) add(['dueTime'], 'Escolha uma data para definir a hora.')
    if (v.recurrence.freq !== 'none' && !v.dueDate) add(['recurrence', 'freq'], 'Defina um prazo para repetir a tarefa.')
    if (v.reminder && !v.dueTime) add(['reminder'], 'Defina a hora do prazo para receber lembrete.')
    if (v.recurrence.until && v.dueDate && v.recurrence.until < v.dueDate) {
      add(['recurrence', 'until'], 'O fim da repetição deve ser depois do prazo.')
    }
    if (v.categoryId === 'new' && !v.newCategoryName) add(['newCategoryName'], 'Dê um nome à categoria.')
  })

export type TaskFormValues = z.infer<typeof taskFormSchema>

export function taskToForm(task: Task | null, tagNames: string[], defaults: Partial<TaskFormValues> = {}): TaskFormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    dueDate: task?.due_date ?? '',
    dueTime: task?.due_time ? task.due_time.slice(0, 5) : '',
    categoryId: task?.category_id ?? 'none',
    goalId: task?.goal_id ?? 'none',
    projectId: task?.project_id ?? 'none',
    newCategoryName: '',
    newCategoryColor: 'blue',
    tags: tagNames,
    recurrence: task ? recurrenceToDraft(task.recurrence) : { ...NO_RECURRENCE },
    reminder: reminderToValue(task?.reminder_offset_minutes),
    ...defaults,
  }
}

export function formToPayload(values: TaskFormValues, categoryId: string | null, previous: Task | null): TaskPayload {
  const recurrence = draftToRecurrence(values.recurrence)
  const completedAt =
    values.status === 'done' ? (previous?.status === 'done' && previous.completed_at ? previous.completed_at : new Date().toISOString()) : null
  return {
    title: values.title.trim(),
    description: values.description,
    status: values.status,
    priority: values.priority,
    due_date: values.dueDate || null,
    due_time: values.dueDate && values.dueTime ? values.dueTime : null,
    category_id: categoryId,
    goal_id: values.goalId === 'none' ? null : values.goalId,
    project_id: values.projectId === 'none' ? null : values.projectId,
    recurrence: values.dueDate && recurrence ? (recurrence as unknown as Json) : null,
    reminder_offset_minutes: values.dueDate && values.dueTime ? valueToReminder(values.reminder) : null,
    completed_at: completedAt,
  }
}
