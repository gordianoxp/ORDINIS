import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import { friendlyError } from '@/features/auth/services/authService'
import { formatNumericDate } from '@/lib/dates'
import type { CategoryColor } from '@/components/ui/ColorDot'
import type { Category, Task, TaskPayload, TaskStatus, TaskTag } from '../types'
import {
  createCategory,
  createTask,
  deleteCategory,
  ensureTags,
  listCategories,
  listTags,
  listTaskTags,
  listTasks,
  restoreTask,
  softDeleteTask,
  spawnNextOccurrence,
  updateCategory,
  updateTask,
  updateTaskStatus,
} from '../services/tasksService'

export const taskKeys = {
  tasks: ['tasks'] as const,
  taskTags: ['task-tags'] as const,
  categories: ['categories'] as const,
  tags: ['tags'] as const,
}

function useOwnedQuery<T>(key: readonly string[], fn: () => Promise<T>) {
  const { user } = useAuth()
  return useQuery({ queryKey: [...key, user?.id], queryFn: fn, enabled: Boolean(user) })
}

export const useTasks = () => useOwnedQuery(taskKeys.tasks, listTasks)
export const useTaskTags = () => useOwnedQuery(taskKeys.taskTags, listTaskTags)
export const useCategories = (scope: Category['scope'] = 'task') =>
  useOwnedQuery([...taskKeys.categories, scope], () => listCategories(scope))
export const useTags = () => useOwnedQuery(taskKeys.tags, listTags)

/** Ações de tarefas: cada uma já cuida de atualizar a tela e de avisar erros. */
export function useTaskActions() {
  const client = useQueryClient()
  const { toast } = useToast()

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: taskKeys.tasks }),
      client.invalidateQueries({ queryKey: taskKeys.taskTags }),
      client.invalidateQueries({ queryKey: taskKeys.tags }),
    ])

  const tagIdsOf = (taskId: string): string[] => {
    const links = client.getQueriesData<TaskTag[]>({ queryKey: taskKeys.taskTags }).flatMap(([, data]) => data ?? [])
    return links.filter((link) => link.task_id === taskId).map((link) => link.tag_id)
  }

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    try {
      return await fn()
    } catch (error) {
      toast(friendlyError(error), 'error')
      await refresh()
      return null
    }
  }

  const restore = (id: string) =>
    run(async () => {
      await restoreTask(id)
      await refresh()
    })

  const save = (input: { task: Task | null; payload: TaskPayload; tagIds: string[] }) =>
    run(async () => {
      const wasDone = input.task?.status === 'done'
      const saved = input.task
        ? await updateTask(input.task.id, input.payload, input.tagIds)
        : await createTask(input.payload, input.tagIds)
      const spawned = saved.status === 'done' && !wasDone ? await spawnNextOccurrence(saved, input.tagIds) : null
      await refresh()
      if (spawned?.due_date) toast(`Próxima ocorrência criada para ${formatNumericDate(spawned.due_date)}.`)
      return saved
    })

  const setStatus = (task: Task, status: TaskStatus) =>
    run(async () => {
      // Atualização otimista: a tarefa muda de estado na hora
      client.setQueriesData<Task[]>({ queryKey: taskKeys.tasks }, (list) =>
        list?.map((item) =>
          item.id === task.id
            ? { ...item, status, completed_at: status === 'done' ? new Date().toISOString() : null }
            : item,
        ),
      )
      const updated = await updateTaskStatus(task, status)
      const spawned = status === 'done' && task.status !== 'done' ? await spawnNextOccurrence(updated, tagIdsOf(task.id)) : null
      await refresh()
      if (spawned?.due_date) toast(`Próxima ocorrência criada para ${formatNumericDate(spawned.due_date)}.`)
      return updated
    })

  const remove = (task: Task) =>
    run(async () => {
      await softDeleteTask(task.id)
      await refresh()
      toast('Tarefa excluída.', 'success', { label: 'Desfazer', onClick: () => void restore(task.id) })
      return true
    })

  const resolveTags = (names: string[]) => run(() => ensureTags(names))

  return { save, setStatus, remove, restore, tagIdsOf, resolveTags }
}

export function useCategoryActions() {
  const client = useQueryClient()
  const { toast } = useToast()
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: taskKeys.categories }),
      client.invalidateQueries({ queryKey: taskKeys.tasks }),
    ])

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    try {
      const result = await fn()
      await refresh()
      return result
    } catch (error) {
      toast(friendlyError(error), 'error')
      return null
    }
  }

  return {
    create: (name: string, color: CategoryColor, scope: Category['scope'] = 'task') => run(() => createCategory({ name, color, scope })),
    update: (id: string, patch: { name?: string; color?: CategoryColor }) => run(() => updateCategory(id, patch)),
    remove: (id: string) => run(() => deleteCategory(id)),
  }
}
