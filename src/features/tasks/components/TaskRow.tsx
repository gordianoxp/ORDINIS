import { CheckButton } from '@/components/ui/CheckButton'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/lib/dates'
import type { Category, Task } from '../types'
import { TaskMeta } from './TaskMeta'

type Props = {
  task: Task
  category?: Category
  tagNames: string[]
  today: ISODate
  onToggle: (done: boolean) => void
  onOpen: () => void
}

export function TaskRow({ task, category, tagNames, today, onToggle, onOpen }: Props) {
  const done = task.status === 'done'
  return (
    <li className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-surface-muted/60">
      <CheckButton
        checked={done}
        onChange={onToggle}
        label={done ? `Reabrir tarefa: ${task.title}` : `Concluir tarefa: ${task.title}`}
        color={moduleColor('tasks')}
      />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 rounded text-left">
        <span className={cn('block text-[0.95rem] leading-snug text-text', done && 'text-muted line-through')}>{task.title}</span>
        <TaskMeta task={task} category={category} tagNames={tagNames} today={today} className="mt-1.5" />
      </button>
    </li>
  )
}
