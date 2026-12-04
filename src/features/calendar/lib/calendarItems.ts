import { addDays, diffDays, parseTime, type ISODate } from '@/lib/dates'
import { occurrencesBetween, parseRecurrence } from '@/lib/recurrence'
import { toZoned } from '@/lib/zoned'
import { isDoneValue, showsOnCalendar } from '@/features/habits/lib/habitStats'
import type { Habit, LogMap } from '@/features/habits/types'
import type { Task } from '@/features/tasks/types'
import type { CalendarEvent, CalendarItem, EventItem } from '../types'

/** Dias e horários (no fuso do usuário) em que o evento começa e termina. */
export function eventSpan(event: CalendarEvent, timeZone: string) {
  const start = toZoned(new Date(event.starts_at), timeZone)
  const end = toZoned(new Date(event.ends_at), timeZone)
  return { startDate: start.date, startMin: start.minutes, endDate: end.date, endMin: end.minutes }
}

/** Expande um evento (inclusive recorrente) em itens por dia dentro do intervalo [from, to]. */
export function expandEvent(event: CalendarEvent, from: ISODate, to: ISODate, timeZone: string): EventItem[] {
  const span = eventSpan(event, timeZone)
  const lengthDays = Math.max(0, diffDays(span.endDate, span.startDate))
  const rule = parseRecurrence(event.recurrence)

  const starts = new Set<ISODate>([span.startDate])
  if (rule) for (const date of occurrencesBetween(span.startDate, rule, addDays(from, -lengthDays), to)) starts.add(date)

  const items: EventItem[] = []
  for (const startDate of starts) {
    const endDate = addDays(startDate, lengthDays)
    if (endDate < from || startDate > to) continue
    const lastDay = endDate < to ? endDate : to
    for (let day = startDate > from ? startDate : from; day <= lastDay; day = addDays(day, 1)) {
      const first = day === startDate
      const last = day === endDate
      items.push({
        kind: 'event',
        key: `${event.id}:${startDate}:${day}`,
        date: day,
        event,
        allDay: event.all_day,
        startMin: event.all_day || !first ? 0 : span.startMin,
        endMin: event.all_day || !last ? 1440 : span.endMin,
        recurring: rule !== null,
      })
    }
  }
  return items
}

type BuildInput = {
  from: ISODate
  to: ISODate
  timeZone: string
  events: CalendarEvent[]
  tasks: Task[]
  habits: Habit[]
  habitLogs: Map<string, LogMap>
}

/** Junta eventos, prazos de tarefas e hábitos com horário, agrupados por dia. */
export function buildCalendarItems({ from, to, timeZone, events, tasks, habits, habitLogs }: BuildInput): Map<ISODate, CalendarItem[]> {
  const byDay = new Map<ISODate, CalendarItem[]>()
  const add = (item: CalendarItem) => {
    const list = byDay.get(item.date)
    if (list) list.push(item)
    else byDay.set(item.date, [item])
  }

  for (const event of events) for (const item of expandEvent(event, from, to, timeZone)) add(item)

  for (const task of tasks) {
    if (task.status === 'done' || !task.due_date || task.due_date < from || task.due_date > to) continue
    add({ kind: 'task', key: `task:${task.id}`, date: task.due_date, task, minutes: task.due_time ? parseTime(task.due_time) : null })
  }

  for (const habit of habits) {
    if (!habit.time_of_day) continue
    const logs = habitLogs.get(habit.id)
    for (let day = from; day <= to; day = addDays(day, 1)) {
      if (!showsOnCalendar(habit, day)) continue
      add({
        kind: 'habit',
        key: `habit:${habit.id}:${day}`,
        date: day,
        habit,
        minutes: parseTime(habit.time_of_day),
        done: isDoneValue(habit, logs?.get(day) ?? 0),
      })
    }
  }

  for (const list of byDay.values()) list.sort(compareItems)
  return byDay
}

/** Início do item em minutos; sem horário (dia inteiro / tarefa sem hora) vem antes. */
export function itemStart(item: CalendarItem): number {
  if (item.kind === 'event') return item.allDay ? -1 : item.startMin
  if (item.kind === 'task') return item.minutes ?? -1
  return item.minutes
}

export function compareItems(a: CalendarItem, b: CalendarItem): number {
  return itemStart(a) - itemStart(b) || itemTitle(a).localeCompare(itemTitle(b), 'pt-BR')
}

export function itemTitle(item: CalendarItem): string {
  return item.kind === 'event' ? item.event.title : item.kind === 'task' ? item.task.title : item.habit.name
}

/** Itens do dia que não têm horário (vão para a faixa "dia inteiro"). */
export const isUntimed = (item: CalendarItem): boolean => itemStart(item) < 0
