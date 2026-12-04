import { supabase } from '@/lib/supabase'
import type { Streak, StreakAchievement, StreakCheckin, StreakFrequency, StreakSchedule } from '../types'
import type { StreakPayload } from '../schemas/streakSchemas'

export async function listStreaks(): Promise<Streak[]> {
  const { data, error } = await supabase.from('streaks').select('*').order('created_at', { ascending: true }).limit(500)
  if (error) throw error
  return data
}
export async function listSchedules(): Promise<StreakSchedule[]> {
  const { data, error } = await supabase.from('streak_schedules').select('*').order('effective_from', { ascending: true }).limit(5000)
  if (error) throw error
  return data
}
export async function listCheckins(): Promise<StreakCheckin[]> {
  const { data, error } = await supabase.from('streak_checkins').select('*').order('check_date', { ascending: true }).limit(50000)
  if (error) throw error
  return data
}
export async function listAchievements(): Promise<StreakAchievement[]> {
  const { data, error } = await supabase.from('streak_achievements').select('*').limit(5000)
  if (error) throw error
  return data
}

export async function createStreak(payload: StreakPayload, frequency: StreakFrequency, weekdays: number[]): Promise<Streak> {
  const { data, error } = await supabase.from('streaks').insert(payload).select('*').single()
  if (error) throw error
  const { error: scheduleError } = await supabase
    .from('streak_schedules')
    .insert({ streak_id: data.id, effective_from: payload.start_date, frequency, weekdays })
  if (scheduleError) {
    await supabase.from('streaks').delete().eq('id', data.id) // não deixa constância sem frequência
    throw scheduleError
  }
  return data
}

export async function updateStreak(id: string, payload: Partial<StreakPayload>): Promise<void> {
  const { error } = await supabase.from('streaks').update(payload).eq('id', id)
  if (error) throw error
}

/** Nova versão da frequência, válida a partir de uma data (o histórico anterior não muda). */
export async function addScheduleVersion(streakId: string, effectiveFrom: string, frequency: StreakFrequency, weekdays: number[]): Promise<void> {
  const { error } = await supabase
    .from('streak_schedules')
    .upsert({ streak_id: streakId, effective_from: effectiveFrom, frequency, weekdays }, { onConflict: 'streak_id,effective_from' })
  if (error) throw error
}

export async function setCheckin(streakId: string, date: string, done: boolean): Promise<void> {
  if (done) {
    const { error } = await supabase.from('streak_checkins').insert({ streak_id: streakId, check_date: date })
    if (error && error.code !== '23505') throw error // 23505: já registrado (outro aparelho)
    return
  }
  const { error } = await supabase.from('streak_checkins').delete().eq('streak_id', streakId).eq('check_date', date)
  if (error) throw error
}

export async function awardAchievement(streakId: string, milestone: number, achievedOn: string): Promise<void> {
  const { error } = await supabase
    .from('streak_achievements')
    .upsert({ streak_id: streakId, milestone, achieved_on: achievedOn }, { onConflict: 'streak_id,milestone', ignoreDuplicates: true })
  if (error) throw error
}

export async function setStreakArchived(id: string, archived: boolean): Promise<void> {
  const { error } = await supabase.from('streaks').update({ archived_at: archived ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}

/** Exclusão definitiva: apaga também registros, versões de frequência e conquistas (cascata). */
export async function deleteStreak(id: string): Promise<void> {
  const { error } = await supabase.from('streaks').delete().eq('id', id)
  if (error) throw error
}
