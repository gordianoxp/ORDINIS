import { supabase } from '@/lib/supabase'
import type { Habit, HabitLog } from '../types'
import type { formToHabitPayload } from '../schemas/habitSchemas'

export type HabitPayload = ReturnType<typeof formToHabitPayload>

export async function listHabits(): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(500)
  if (error) throw error
  return data
}

export async function listHabitLogs(from: string, to: string): Promise<HabitLog[]> {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('*')
    .gte('log_date', from)
    .lte('log_date', to)
    .limit(5000)
  if (error) throw error
  return data
}

export async function createHabit(payload: HabitPayload): Promise<Habit> {
  const { data, error } = await supabase.from('habits').insert(payload).select('*').single()
  if (error) throw error
  return data
}

export async function updateHabit(id: string, payload: HabitPayload): Promise<Habit> {
  const { data, error } = await supabase.from('habits').update(payload).eq('id', id).select('*').single()
  if (error) throw error
  return data
}

export async function setHabitArchived(id: string, archived: boolean): Promise<void> {
  const { error } = await supabase
    .from('habits')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', id)
  if (error) throw error
}

export async function softDeleteHabit(id: string): Promise<void> {
  const { error } = await supabase.from('habits').update({ deleted_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function restoreHabit(id: string): Promise<void> {
  const { error } = await supabase.from('habits').update({ deleted_at: null }).eq('id', id)
  if (error) throw error
}

/** Grava a quantidade do dia; zero apaga o registro. */
export async function setHabitLog(habitId: string, date: string, value: number): Promise<void> {
  if (value <= 0) {
    const { error } = await supabase.from('habit_logs').delete().eq('habit_id', habitId).eq('log_date', date)
    if (error) throw error
    return
  }
  const { error } = await supabase
    .from('habit_logs')
    .upsert({ habit_id: habitId, log_date: date, value }, { onConflict: 'habit_id,log_date' })
  if (error) throw error
}
