import { supabase } from '@/lib/supabase'
import type { Goal, GoalStatus, Milestone } from '../types'

export type GoalPayload = Pick<Goal, 'name' | 'description' | 'category_id' | 'start_date' | 'due_date' | 'progress' | 'notes'>

export async function listGoals(): Promise<Goal[]> {
  const { data, error } = await supabase.from('goals').select('*').is('deleted_at', null).order('created_at', { ascending: false }).limit(500)
  if (error) throw error
  return data
}
export async function listMilestones(): Promise<Milestone[]> {
  const { data, error } = await supabase.from('goal_milestones').select('*').order('position', { ascending: true }).limit(5000)
  if (error) throw error
  return data
}
export async function createGoal(payload: GoalPayload): Promise<Goal> {
  const { data, error } = await supabase.from('goals').insert(payload).select('*').single()
  if (error) throw error
  return data
}
export async function updateGoal(id: string, patch: Partial<GoalPayload> & { status?: GoalStatus }): Promise<void> {
  const { error } = await supabase.from('goals').update(patch).eq('id', id)
  if (error) throw error
}
export async function addMilestone(goalId: string, title: string, position: number): Promise<void> {
  const { error } = await supabase.from('goal_milestones').insert({ goal_id: goalId, title: title.trim(), position })
  if (error) throw error
}
export async function setMilestoneDone(id: string, done: boolean): Promise<void> {
  const { error } = await supabase.from('goal_milestones').update({ done, done_at: done ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}
export async function renameMilestone(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('goal_milestones').update({ title: title.trim() }).eq('id', id)
  if (error) throw error
}
export async function removeMilestone(id: string): Promise<void> {
  const { error } = await supabase.from('goal_milestones').delete().eq('id', id)
  if (error) throw error
}
/** Vincula (ou desvincula, com null) uma tarefa a um objetivo. */
export async function linkTaskToGoal(taskId: string, goalId: string | null): Promise<void> {
  const { error } = await supabase.from('tasks').update({ goal_id: goalId }).eq('id', taskId)
  if (error) throw error
}
export async function linkHabitToGoal(habitId: string, goalId: string | null): Promise<void> {
  const { error } = await supabase.from('habits').update({ goal_id: goalId }).eq('id', habitId)
  if (error) throw error
}
