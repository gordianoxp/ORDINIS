import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import { friendlyError } from '@/features/auth/services/authService'
import type { Habit, HabitLog } from '../types'
import {
  createHabit,
  listHabitLogs,
  listHabits,
  restoreHabit,
  setHabitArchived,
  setHabitLog,
  softDeleteHabit,
  updateHabit,
  type HabitPayload,
} from '../services/habitsService'

export const habitKeys = { habits: ['habits'] as const, logs: ['habit-logs'] as const }

export function useHabits() {
  const { user } = useAuth()
  return useQuery({ queryKey: [...habitKeys.habits, user?.id], queryFn: listHabits, enabled: Boolean(user) })
}

export function useHabitLogs(from: string, to: string) {
  const { user } = useAuth()
  return useQuery({
    queryKey: [...habitKeys.logs, user?.id, from, to],
    queryFn: () => listHabitLogs(from, to),
    enabled: Boolean(user),
  })
}

export function useHabitActions() {
  const client = useQueryClient()
  const { toast } = useToast()

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: habitKeys.habits }),
      client.invalidateQueries({ queryKey: habitKeys.logs }),
    ])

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
      await restoreHabit(id)
      await refresh()
    })

  return {
    save: (habit: Habit | null, payload: HabitPayload) =>
      run(async () => {
        const saved = habit ? await updateHabit(habit.id, payload) : await createHabit(payload)
        await refresh()
        return saved
      }),

    archive: (habit: Habit, archived: boolean) =>
      run(async () => {
        await setHabitArchived(habit.id, archived)
        await refresh()
        toast(archived ? 'Hábito arquivado.' : 'Hábito reativado.')
        return true
      }),

    remove: (habit: Habit) =>
      run(async () => {
        await softDeleteHabit(habit.id)
        await refresh()
        toast('Hábito excluído.', 'success', { label: 'Desfazer', onClick: () => void restore(habit.id) })
        return true
      }),

    /** Registra a quantidade do dia, com resposta imediata na tela. */
    setLog: (habitId: string, date: string, value: number) =>
      run(async () => {
        client.setQueriesData<HabitLog[]>({ queryKey: habitKeys.logs }, (logs) => {
          if (!logs) return logs
          const others = logs.filter((l) => !(l.habit_id === habitId && l.log_date === date))
          if (value <= 0) return others
          const existing = logs.find((l) => l.habit_id === habitId && l.log_date === date)
          const next: HabitLog = existing
            ? { ...existing, value }
            : { id: `tmp-${habitId}-${date}`, user_id: '', habit_id: habitId, log_date: date, value, created_at: '', updated_at: '' }
          return [...others, next]
        })
        await setHabitLog(habitId, date, value)
        await client.invalidateQueries({ queryKey: habitKeys.logs })
        return true
      }),
  }
}
