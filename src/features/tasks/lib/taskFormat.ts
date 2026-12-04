import { diffDays, formatDayMonth, weekday, WEEKDAY_SHORT, type ISODate } from '@/lib/dates'
import type { Task } from '../types'

export function dueLabel(dueDate: ISODate, today: ISODate): string {
  const diff = diffDays(dueDate, today)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  if (diff === -1) return 'Ontem'
  return `${WEEKDAY_SHORT[weekday(dueDate)]}, ${formatDayMonth(dueDate)}`
}

export const isOverdue = (task: Task, today: ISODate): boolean =>
  task.status !== 'done' && !!task.due_date && task.due_date < today
