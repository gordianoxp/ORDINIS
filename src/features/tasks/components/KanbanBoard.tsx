import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/lib/dates'
import { sortTasks } from '../lib/taskFilters'
import { STATUSES, STATUS_LABEL, type Category, type Task, type TaskStatus } from '../types'
import { TaskMeta } from './TaskMeta'

type Props = {
  tasks: Task[]
  categories: Category[]
  tagNamesByTask: Map<string, string[]>
  today: ISODate
  onOpen: (task: Task) => void
  onMove: (task: Task, status: TaskStatus) => void
}

const DONE_LIMIT = 30

/** Quadro Kanban: arraste os cartões entre colunas ou use as setas (teclado e celular). */
export function KanbanBoard({ tasks, categories, tagNamesByTask, today, onOpen, onMove }: Props) {
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUSES.map((status, columnIndex) => {
        const all = sortTasks(tasks.filter((t) => t.status === status))
        const shown = status === 'done' ? all.slice(0, DONE_LIMIT) : all
        const prev = STATUSES[columnIndex - 1]
        const next = STATUSES[columnIndex + 1]
        return (
          <section
            key={status}
            aria-label={STATUS_LABEL[status]}
            onDragOver={(event) => {
              event.preventDefault()
              setDragOver(status)
            }}
            onDragLeave={() => setDragOver((current) => (current === status ? null : current))}
            onDrop={(event) => {
              event.preventDefault()
              setDragOver(null)
              const id = event.dataTransfer.getData('text/plain')
              const task = tasks.find((t) => t.id === id)
              if (task && task.status !== status) onMove(task, status)
            }}
            className={cn(
              'flex min-h-48 flex-col rounded-xl border border-border bg-surface-muted/50 p-3 transition-colors',
              dragOver === status && 'border-primary/60 bg-accent-soft',
            )}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-serif text-base font-medium text-text">{STATUS_LABEL[status]}</h2>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs tabular-nums text-muted">{all.length}</span>
            </header>
            <ul className="flex flex-1 flex-col gap-2">
              {shown.map((task) => (
                <li
                  key={task.id}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData('text/plain', task.id)}
                  className="cursor-grab rounded-lg border border-border bg-surface p-3 active:cursor-grabbing"
                >
                  <button type="button" onClick={() => onOpen(task)} className="block w-full rounded text-left">
                    <span className={cn('block text-sm leading-snug text-text', status === 'done' && 'text-muted line-through')}>
                      {task.title}
                    </span>
                    <TaskMeta
                      task={task}
                      category={categories.find((c) => c.id === task.category_id)}
                      tagNames={tagNamesByTask.get(task.id) ?? []}
                      today={today}
                      className="mt-2"
                    />
                  </button>
                  <div className="mt-2 flex justify-end gap-1">
                    {prev && (
                      <IconButton label={`Mover “${task.title}” para ${STATUS_LABEL[prev]}`} className="size-8" onClick={() => onMove(task, prev)}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                      </IconButton>
                    )}
                    {next && (
                      <IconButton label={`Mover “${task.title}” para ${STATUS_LABEL[next]}`} className="size-8" onClick={() => onMove(task, next)}>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </IconButton>
                    )}
                  </div>
                </li>
              ))}
              {shown.length === 0 && <li className="px-1 py-4 text-center text-sm text-muted">Nenhuma tarefa</li>}
            </ul>
            {status === 'done' && all.length > DONE_LIMIT && (
              <p className="mt-2 px-1 text-xs text-muted">Mostrando as {DONE_LIMIT} mais recentes.</p>
            )}
          </section>
        )
      })}
    </div>
  )
}
