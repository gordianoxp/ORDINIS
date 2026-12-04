import type { Database } from '@/types/database.types'

type Tables = Database['public']['Tables']

export type Task = Tables['tasks']['Row']
export type TaskInsert = Tables['tasks']['Insert']
export type Category = Tables['categories']['Row']
export type Tag = Tables['tags']['Row']
export type TaskTag = Pick<Tables['task_tags']['Row'], 'task_id' | 'tag_id'>

export type TaskStatus = Task['status']
export type TaskPriority = Task['priority']

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluída',
}
export const STATUSES: TaskStatus[] = ['todo', 'doing', 'done']

export const PRIORITY_LABEL: Record<TaskPriority, string> = { high: 'Alta', medium: 'Média', low: 'Baixa' }
export const PRIORITY_RANK: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }

/** Campos gravados no banco (sem id, usuário e carimbos de data). */
export type TaskPayload = Pick<
  TaskInsert,
  | 'title'
  | 'description'
  | 'status'
  | 'priority'
  | 'due_date'
  | 'due_time'
  | 'category_id'
  | 'recurrence'
  | 'reminder_offset_minutes'
  | 'goal_id'
  | 'project_id'
  | 'completed_at'
>
