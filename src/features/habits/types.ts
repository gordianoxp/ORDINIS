import type { Database } from '@/types/database.types'

export type Habit = Database['public']['Tables']['habits']['Row']
export type HabitLog = Database['public']['Tables']['habit_logs']['Row']
export type HabitFrequency = Habit['frequency']

/** Registros de um hábito: data → quantidade registrada naquele dia. */
export type LogMap = Map<string, number>
