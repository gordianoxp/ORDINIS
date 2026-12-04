import type { Database } from '@/types/database.types'
import type { ISODate } from '@/lib/dates'
import type { Habit } from '@/features/habits/types'
import type { Task } from '@/features/tasks/types'

export type CalendarEvent = Database['public']['Tables']['events']['Row']
export type EventInsert = Database['public']['Tables']['events']['Insert']

export type EventPayload = Pick<
  EventInsert,
  'title' | 'description' | 'location' | 'starts_at' | 'ends_at' | 'all_day' | 'recurrence' | 'reminder_offset_minutes'
>

/** Um evento em um dia específico (eventos longos ou recorrentes geram vários). */
export type EventItem = {
  kind: 'event'
  key: string
  date: ISODate
  event: CalendarEvent
  allDay: boolean
  /** minutos desde 00:00 nesse dia (0–1440) */
  startMin: number
  endMin: number
  recurring: boolean
}
export type TaskItem = { kind: 'task'; key: string; date: ISODate; task: Task; minutes: number | null }
export type HabitItem = { kind: 'habit'; key: string; date: ISODate; habit: Habit; minutes: number; done: boolean }
export type CalendarItem = EventItem | TaskItem | HabitItem
