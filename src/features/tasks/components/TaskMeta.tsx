import { Bell, CalendarDays, Flag, Repeat } from 'lucide-react'
import { ColorDot } from '@/components/ui/ColorDot'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/lib/dates'
import { dueLabel, isOverdue } from '../lib/taskFormat'
import { PRIORITY_LABEL, type Category, type Task } from '../types'

const PRIORITY_COLOR = { high: 'var(--danger)', medium: 'var(--c-amber)', low: 'var(--text-muted)' } as const

type Props = { task: Task; category?: Category; tagNames: string[]; today: ISODate; className?: string }

/** Linha de detalhes de uma tarefa: prazo, prioridade, repetição, lembrete, categoria e etiquetas. */
export function TaskMeta({ task, category, tagNames, today, className }: Props) {
  const overdue = isOverdue(task, today)
  return (
    <span className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted', className)}>
      {task.due_date && (
        <span className={cn('inline-flex items-center gap-1', overdue && 'font-medium text-danger')}>
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {dueLabel(task.due_date, today)}
          {task.due_time ? ` · ${task.due_time.slice(0, 5)}` : ''}
          {overdue && <span className="sr-only"> (atrasada)</span>}
        </span>
      )}
      <span className="inline-flex items-center gap-1" style={{ color: PRIORITY_COLOR[task.priority] }}>
        <Flag className="size-3.5" aria-hidden="true" />
        {PRIORITY_LABEL[task.priority]}
        <span className="sr-only"> prioridade</span>
      </span>
      {task.recurrence != null && (
        <span className="inline-flex items-center gap-1">
          <Repeat className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Repete</span>
        </span>
      )}
      {task.reminder_offset_minutes != null && (
        <span className="inline-flex items-center gap-1">
          <Bell className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Com lembrete</span>
        </span>
      )}
      {category && (
        <span className="inline-flex items-center gap-1.5">
          <ColorDot color={category.color} />
          {category.name}
        </span>
      )}
      {tagNames.map((name) => (
        <span key={name}>#{name}</span>
      ))}
    </span>
  )
}
