import type { Database } from '@/types/database.types'

type T = Database['public']['Tables']
export type Goal = T['goals']['Row']
export type Milestone = T['goal_milestones']['Row']
export type GoalStatus = Goal['status']
