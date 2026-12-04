import type { Database } from '@/types/database.types'

type T = Database['public']['Tables']
export type Streak = T['streaks']['Row']
export type StreakSchedule = T['streak_schedules']['Row']
export type StreakCheckin = T['streak_checkins']['Row']
export type StreakAchievement = T['streak_achievements']['Row']
export type StreakFrequency = StreakSchedule['frequency']
