import { supabase } from '@/lib/supabase'
import { nextOccurrence, parseRecurrence } from '@/lib/recurrence'
import type { CategoryColor } from '@/components/ui/ColorDot'
import { AppError } from '@/features/auth/services/authService'
import type { Category, Tag, Task, TaskPayload, TaskStatus, TaskTag } from '../types'

const UNIQUE_VIOLATION = '23505'

export async function listTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(2000)
  if (error) throw error
  return data
}

export async function listTaskTags(): Promise<TaskTag[]> {
  const { data, error } = await supabase.from('task_tags').select('*').limit(5000)
  if (error) throw error
  return data.map(({ task_id, tag_id }) => ({ task_id, tag_id }))
}

export async function listCategories(scope: Category['scope'] = 'task'): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').eq('scope', scope).order('name')
  if (error) throw error
  return data
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await supabase.from('tags').select('*').order('name')
  if (error) throw error
  return data
}

// ---------------------------------------------------------------- categorias

export async function createCategory(input: { name: string; color: CategoryColor; scope?: Category['scope'] }): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ name: input.name.trim(), color: input.color, scope: input.scope ?? 'task' })
    .select('*')
    .single()
  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw new AppError('Já existe uma categoria com esse nome.')
    throw error
  }
  return data
}

export async function updateCategory(id: string, patch: { name?: string; color?: CategoryColor }): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update({ ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) })
    .eq('id', id)
    .select('*')
    .single()
  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw new AppError('Já existe uma categoria com esse nome.')
    throw error
  }
  return data
}

/** As tarefas da categoria ficam sem categoria (o banco faz isso sozinho). */
export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------- etiquetas

/** Garante que as etiquetas existam (sem diferenciar maiúsculas) e devolve seus ids, na mesma ordem. */
export async function ensureTags(names: string[]): Promise<string[]> {
  const wanted: string[] = []
  for (const raw of names) {
    const name = raw.trim()
    if (name && !wanted.some((w) => w.toLowerCase() === name.toLowerCase())) wanted.push(name)
  }
  if (wanted.length === 0) return []

  const byName = new Map<string, string>()
  const load = async () => {
    for (const tag of await listTags()) byName.set(tag.name.trim().toLowerCase(), tag.id)
  }
  await load()

  const missing = wanted.filter((name) => !byName.has(name.toLowerCase()))
  if (missing.length > 0) {
    const { error } = await supabase.from('tags').insert(missing.map((name) => ({ name })))
    if (error && error.code !== UNIQUE_VIOLATION) throw error
    await load()
  }
  return wanted.map((name) => byName.get(name.toLowerCase())).filter((id): id is string => Boolean(id))
}

async function syncTaskTags(taskId: string, tagIds: string[]): Promise<void> {
  const { data, error } = await supabase.from('task_tags').select('tag_id').eq('task_id', taskId)
  if (error) throw error
  const current = data.map((row) => row.tag_id)
  const toRemove = current.filter((id) => !tagIds.includes(id))
  const toAdd = tagIds.filter((id) => !current.includes(id))

  if (toRemove.length > 0) {
    const { error: removeError } = await supabase.from('task_tags').delete().eq('task_id', taskId).in('tag_id', toRemove)
    if (removeError) throw removeError
  }
  if (toAdd.length > 0) {
    const { error: addError } = await supabase.from('task_tags').insert(toAdd.map((tag_id) => ({ task_id: taskId, tag_id })))
    if (addError) throw addError
  }
}

// ------------------------------------------------------------------- tarefas

export async function createTask(payload: TaskPayload, tagIds: string[]): Promise<Task> {
  const { data, error } = await supabase.from('tasks').insert(payload).select('*').single()
  if (error) throw error
  if (tagIds.length > 0) await syncTaskTags(data.id, tagIds)
  return data
}

export async function updateTask(id: string, payload: TaskPayload, tagIds: string[]): Promise<Task> {
  const { data, error } = await supabase.from('tasks').update(payload).eq('id', id).select('*').single()
  if (error) throw error
  await syncTaskTags(id, tagIds)
  return data
}

export async function updateTaskStatus(task: Task, status: TaskStatus): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update({ status, completed_at: status === 'done' ? new Date().toISOString() : null })
    .eq('id', task.id)
    .select('*')
    .single()
  if (error) throw error
  return data
}

/**
 * Tarefa recorrente concluída → cria a próxima ocorrência (mesmos dados, novo prazo).
 * Devolve a nova tarefa, ou null se a série terminou ou a tarefa não se repete.
 */
export async function spawnNextOccurrence(task: Task, tagIds: string[]): Promise<Task | null> {
  const rule = parseRecurrence(task.recurrence)
  if (!rule || !task.due_date) return null
  const nextDate = nextOccurrence(task.due_date, rule)
  if (!nextDate) return null

  return createTask(
    {
      title: task.title,
      description: task.description,
      status: 'todo',
      priority: task.priority,
      due_date: nextDate,
      due_time: task.due_time,
      category_id: task.category_id,
      recurrence: task.recurrence,
      reminder_offset_minutes: task.reminder_offset_minutes,
      goal_id: task.goal_id,
      project_id: task.project_id,
      completed_at: null,
    },
    tagIds,
  )
}

/** "Excluir" = marcar como excluída (permite desfazer). */
export async function softDeleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').update({ deleted_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function restoreTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').update({ deleted_at: null }).eq('id', id)
  if (error) throw error
}
