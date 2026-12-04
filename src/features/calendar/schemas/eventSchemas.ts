import { z } from 'zod'
import { formatTime, isISODate, parseTime, type ISODate } from '@/lib/dates'
import { draftToRecurrence, NO_RECURRENCE, recurrenceToDraft } from '@/lib/recurrenceDraft'
import { fromZoned, toZoned } from '@/lib/zoned'
import { reminderToValue, valueToReminder } from '@/features/reminders/options'
import { recurrenceDraftSchema } from '@/features/tasks/schemas/taskSchemas'
import type { Json } from '@/types/database.types'
import type { CalendarEvent, EventPayload } from '../types'

const time = z.string().refine((v) => v === '' || /^\d{2}:\d{2}$/.test(v), 'Hora inválida.')

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Dê um título ao evento.').max(200, 'O título deve ter no máximo 200 caracteres.'),
    description: z.string().max(5000, 'A descrição deve ter no máximo 5000 caracteres.'),
    location: z.string().max(200, 'O local deve ter no máximo 200 caracteres.'),
    allDay: z.boolean(),
    startDate: z.string().refine(isISODate, 'Data inválida.'),
    startTime: time,
    endDate: z.string().refine(isISODate, 'Data inválida.'),
    endTime: time,
    recurrence: recurrenceDraftSchema,
    reminder: z.string(),
  })
  .superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
    if (!isISODate(v.startDate) || !isISODate(v.endDate)) return
    if (!v.allDay) {
      if (!v.startTime) add('startTime', 'Informe a hora de início.')
      if (!v.endTime) add('endTime', 'Informe a hora de término.')
      if (v.startTime && v.endTime && `${v.endDate}T${v.endTime}` < `${v.startDate}T${v.startTime}`) {
        add('endDate', 'O término deve ser depois do início.')
      }
    } else if (v.endDate < v.startDate) {
      add('endDate', 'O término deve ser depois do início.')
    }
    if (v.recurrence.until && v.recurrence.until < v.startDate) add('recurrence', 'O fim da repetição deve ser depois do início.')
  })

export type EventFormValues = z.infer<typeof eventFormSchema>

export type EventDefaults = { date: ISODate; startMin?: number }

export function eventToForm(event: CalendarEvent | null, timeZone: string, defaults: EventDefaults): EventFormValues {
  if (event) {
    const start = toZoned(new Date(event.starts_at), timeZone)
    const end = toZoned(new Date(event.ends_at), timeZone)
    return {
      title: event.title,
      description: event.description,
      location: event.location,
      allDay: event.all_day,
      startDate: start.date,
      startTime: event.all_day ? '09:00' : formatTime(start.minutes),
      endDate: end.date,
      endTime: event.all_day ? '10:00' : formatTime(end.minutes),
      recurrence: recurrenceToDraft(event.recurrence),
      reminder: reminderToValue(event.reminder_offset_minutes),
    }
  }
  const startMin = defaults.startMin ?? 9 * 60
  const endMin = Math.min(startMin + 60, 23 * 60 + 59)
  return {
    title: '',
    description: '',
    location: '',
    allDay: false,
    startDate: defaults.date,
    startTime: formatTime(startMin),
    endDate: defaults.date,
    endTime: formatTime(endMin),
    recurrence: { ...NO_RECURRENCE },
    reminder: '',
  }
}

export function formToEventPayload(v: EventFormValues, timeZone: string): EventPayload {
  const startMin = v.allDay ? 0 : parseTime(v.startTime)
  const endMin = v.allDay ? 23 * 60 + 59 : parseTime(v.endTime)
  const recurrence = draftToRecurrence(v.recurrence)
  return {
    title: v.title.trim(),
    description: v.description,
    location: v.location.trim(),
    starts_at: fromZoned(v.startDate, startMin, timeZone).toISOString(),
    ends_at: fromZoned(v.endDate, endMin, timeZone).toISOString(),
    all_day: v.allDay,
    recurrence: recurrence ? (recurrence as unknown as Json) : null,
    // lembrete não se aplica a eventos de dia inteiro (não têm hora)
    reminder_offset_minutes: v.allDay ? null : valueToReminder(v.reminder),
  }
}
