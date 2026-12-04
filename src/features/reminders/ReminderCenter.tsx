import { useEffect, useRef } from 'react'
import { useToast } from '@/components/shared/Toast'
import { useEvents } from '@/features/calendar/hooks/useEvents'
import { expandEvent } from '@/features/calendar/lib/calendarItems'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useTasks } from '@/features/tasks/hooks/useTasks'
import { safeTimezone } from '@/lib/date'
import { addDays, formatTime, parseTime } from '@/lib/dates'
import { fromZoned, toZoned } from '@/lib/zoned'

const STORAGE_KEY = 'ordinis-notified'
const CHECK_EVERY_MS = 30_000
/** Lembretes mais antigos que isso não são mais mostrados (ex.: o app ficou fechado). */
const MAX_LATE_MS = 6 * 60 * 60 * 1000

type Due = { key: string; title: string; whenMin: number; at: number; prefix: string }

function loadNotified(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}
function saveNotified(set: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set].slice(-300)))
  } catch {
    /* sem armazenamento: o aviso pode repetir, sem prejuízo */
  }
}

/**
 * Lembretes dentro do app: enquanto o Ordinis estiver aberto, avisa na hora marcada
 * (e, se o navegador permitir, também com notificação do sistema).
 * Avisos com o app fechado exigem notificações push, previstas para uma etapa futura.
 */
export function ReminderCenter() {
  const { data: profile } = useProfile()
  const tasks = useTasks().data
  const events = useEvents().data
  const { toast } = useToast()
  const timeZone = safeTimezone(profile?.timezone)
  const latest = useRef({ tasks, events, timeZone })
  latest.current = { tasks, events, timeZone }

  useEffect(() => {
    const check = () => {
      const { tasks, events, timeZone } = latest.current
      const now = Date.now()
      const today = toZoned(new Date(now), timeZone).date
      const due: Due[] = []

      for (const task of tasks ?? []) {
        if (task.status === 'done' || !task.due_date || !task.due_time || task.reminder_offset_minutes == null) continue
        const minutes = parseTime(task.due_time)
        const at = fromZoned(task.due_date, minutes, timeZone).getTime() - task.reminder_offset_minutes * 60_000
        due.push({ key: `task:${task.id}:${task.due_date}:${task.due_time}`, title: task.title, whenMin: minutes, at, prefix: 'Tarefa' })
      }
      for (const event of events ?? []) {
        if (event.reminder_offset_minutes == null || event.all_day) continue
        for (const item of expandEvent(event, addDays(today, -1), addDays(today, 2), timeZone)) {
          if (item.startMin === 0 && item.endMin === 1440) continue
          const at = fromZoned(item.date, item.startMin, timeZone).getTime() - event.reminder_offset_minutes * 60_000
          due.push({ key: `event:${event.id}:${item.date}:${item.startMin}`, title: event.title, whenMin: item.startMin, at, prefix: 'Evento' })
        }
      }

      const notified = loadNotified()
      let changed = false
      for (const item of due) {
        if (item.at > now || now - item.at > MAX_LATE_MS || notified.has(item.key)) continue
        notified.add(item.key)
        changed = true
        const message = `${item.prefix} às ${formatTime(item.whenMin)}: ${item.title}`
        toast(message)
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Ordinis', { body: message, tag: item.key })
          } catch {
            /* alguns navegadores móveis bloqueiam o construtor: o aviso em tela já foi mostrado */
          }
        }
      }
      if (changed) saveNotified(notified)
    }

    check()
    const id = window.setInterval(check, CHECK_EVERY_MS)
    return () => window.clearInterval(id)
  }, [toast])

  return null
}
