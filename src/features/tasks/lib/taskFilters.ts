import type { ISODate } from '@/lib/dates'
import { PRIORITY_RANK, type Category, type Task } from '../types'

export type TaskView = 'all' | 'today' | 'upcoming' | 'overdue' | 'done' | 'category'

const isOpen = (task: Task) => task.status !== 'done'

/** Minúsculas e sem acentos, para busca tolerante. */
export const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** A situacao 'every' inclui todas as tarefas (usada pelo quadro Kanban). */
export function matchesView(task: Task, view: TaskView | 'every', today: ISODate): boolean {
  switch (view) {
    case 'every':
      return true
    case 'all':
    case 'category':
      return isOpen(task)
    case 'today':
      return isOpen(task) && task.due_date === today
    case 'upcoming':
      return isOpen(task) && !!task.due_date && task.due_date > today
    case 'overdue':
      return isOpen(task) && !!task.due_date && task.due_date < today
    case 'done':
      return task.status === 'done'
  }
}

export function filterTasks(
  tasks: Task[],
  opts: { view: TaskView | 'every'; today: ISODate; categoryId: string; query: string },
): Task[] {
  const q = normalize(opts.query.trim())
  return tasks.filter((task) => {
    if (!matchesView(task, opts.view, opts.today)) return false
    if (opts.categoryId === 'none' && task.category_id) return false
    if (opts.categoryId !== 'all' && opts.categoryId !== 'none' && task.category_id !== opts.categoryId) return false
    if (q && !normalize(`${task.title} ${task.description}`).includes(q)) return false
    return true
  })
}

/** Prazo mais próximo primeiro (sem prazo no fim), depois prioridade; concluídas: mais recentes primeiro. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.status === 'done' && b.status === 'done') return (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
    const da = a.due_date ?? '9999-99-99'
    const db = b.due_date ?? '9999-99-99'
    if (da !== db) return da.localeCompare(db)
    const ta = a.due_time ?? '99:99'
    const tb = b.due_time ?? '99:99'
    if (ta !== tb) return ta.localeCompare(tb)
    if (a.priority !== b.priority) return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    return b.created_at.localeCompare(a.created_at)
  })
}

export function countByView(tasks: Task[], today: ISODate): Record<TaskView, number> {
  const views: TaskView[] = ['all', 'today', 'upcoming', 'overdue', 'done', 'category']
  return Object.fromEntries(views.map((v) => [v, tasks.filter((t) => matchesView(t, v, today)).length])) as Record<TaskView, number>
}

export type TaskGroup = { category: Category | null; tasks: Task[] }

/** Agrupa por categoria (categorias na ordem do nome; "Sem categoria" por último). */
export function groupByCategory(tasks: Task[], categories: Category[]): TaskGroup[] {
  const groups: TaskGroup[] = [...categories]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((category) => ({ category, tasks: tasks.filter((t) => t.category_id === category.id) }))
  groups.push({ category: null, tasks: tasks.filter((t) => !t.category_id || !categories.some((c) => c.id === t.category_id)) })
  return groups.filter((g) => g.tasks.length > 0)
}
