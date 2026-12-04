import { supabase } from '@/lib/supabase'
import type { CalendarEvent, EventPayload } from '../types'

export async function listEvents(): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .is('deleted_at', null)
    .order('starts_at', { ascending: true })
    .limit(2000)
  if (error) throw error
  return data
}

export async function createEvent(payload: EventPayload): Promise<CalendarEvent> {
  const { data, error } = await supabase.from('events').insert(payload).select('*').single()
  if (error) throw error
  return data
}

export async function updateEvent(id: string, payload: Partial<EventPayload>): Promise<CalendarEvent> {
  const { data, error } = await supabase.from('events').update(payload).eq('id', id).select('*').single()
  if (error) throw error
  return data
}

export async function softDeleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').update({ deleted_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function restoreEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').update({ deleted_at: null }).eq('id', id)
  if (error) throw error
}
