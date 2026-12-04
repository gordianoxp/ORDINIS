import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import { friendlyError } from '@/features/auth/services/authService'
import type { CalendarEvent, EventPayload } from '../types'
import { createEvent, listEvents, restoreEvent, softDeleteEvent, updateEvent } from '../services/eventsService'

export const eventKeys = { events: ['events'] as const }

export function useEvents() {
  const { user } = useAuth()
  return useQuery({ queryKey: [...eventKeys.events, user?.id], queryFn: listEvents, enabled: Boolean(user) })
}

export function useEventActions() {
  const client = useQueryClient()
  const { toast } = useToast()
  const refresh = () => client.invalidateQueries({ queryKey: eventKeys.events })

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
      await restoreEvent(id)
      await refresh()
    })

  return {
    save: (event: CalendarEvent | null, payload: EventPayload) =>
      run(async () => {
        const saved = event ? await updateEvent(event.id, payload) : await createEvent(payload)
        await refresh()
        return saved
      }),

    /** Reagendar: troca apenas as datas. */
    reschedule: (event: CalendarEvent, startsAt: string, endsAt: string) =>
      run(async () => {
        client.setQueriesData<CalendarEvent[]>({ queryKey: eventKeys.events }, (list) =>
          list?.map((e) => (e.id === event.id ? { ...e, starts_at: startsAt, ends_at: endsAt } : e)),
        )
        const saved = await updateEvent(event.id, { starts_at: startsAt, ends_at: endsAt })
        await refresh()
        return saved
      }),

    remove: (event: CalendarEvent) =>
      run(async () => {
        await softDeleteEvent(event.id)
        await refresh()
        toast('Evento excluído.', 'success', { label: 'Desfazer', onClick: () => void restore(event.id) })
        return true
      }),
  }
}
