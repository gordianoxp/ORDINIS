import { useMemo } from 'react'
import { useCelebration } from '@/components/shared/Celebration'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import type { ISODate } from '@/lib/dates'
import type { Streak, StreakAchievement, StreakFrequency } from '../types'
import { checkInProblem, computeStats, milestonesReached, sortSchedules, type Schedule, type StreakStats } from '../lib/streakLogic'
import type { StreakPayload } from '../schemas/streakSchemas'
import {
  addScheduleVersion, awardAchievement, createStreak, deleteStreak, listAchievements, listCheckins, listSchedules,
  listStreaks, setCheckin, setStreakArchived, updateStreak,
} from '../services/streaksService'

const KEYS = [['streaks'], ['streak-schedules'], ['streak-checkins'], ['streak-achievements']] as const

export type StreakItem = {
  streak: Streak
  schedules: Schedule[]
  checkins: Set<ISODate>
  achievements: StreakAchievement[]
}

export function statsOf(item: StreakItem, today: ISODate): StreakStats {
  return computeStats({ start: item.streak.start_date, today, schedules: item.schedules, checkins: item.checkins, goalDays: item.streak.goal_days })
}

/** Constâncias com frequência, registros e conquistas já reunidos. */
export function useStreakItems() {
  const streaks = useOwnedQuery(['streaks'], listStreaks)
  const schedules = useOwnedQuery(['streak-schedules'], listSchedules)
  const checkins = useOwnedQuery(['streak-checkins'], listCheckins)
  const achievements = useOwnedQuery(['streak-achievements'], listAchievements)

  const items = useMemo<StreakItem[]>(() => {
    const sBy = new Map<string, Schedule[]>()
    for (const s of schedules.data ?? []) sBy.set(s.streak_id, [...(sBy.get(s.streak_id) ?? []), { effective_from: s.effective_from, frequency: s.frequency, weekdays: s.weekdays }])
    const cBy = new Map<string, Set<ISODate>>()
    for (const c of checkins.data ?? []) (cBy.get(c.streak_id) ?? cBy.set(c.streak_id, new Set()).get(c.streak_id)!).add(c.check_date)
    const aBy = new Map<string, StreakAchievement[]>()
    for (const a of achievements.data ?? []) aBy.set(a.streak_id, [...(aBy.get(a.streak_id) ?? []), a])
    return (streaks.data ?? []).map((streak) => ({
      streak,
      schedules: sortSchedules(sBy.get(streak.id) ?? []),
      checkins: cBy.get(streak.id) ?? new Set<ISODate>(),
      achievements: aBy.get(streak.id) ?? [],
    }))
  }, [streaks.data, schedules.data, checkins.data, achievements.data])

  return {
    items,
    loading: streaks.isPending || schedules.isPending || checkins.isPending || achievements.isPending,
    failed: streaks.isError || schedules.isError || checkins.isError || achievements.isError,
  }
}

export function useStreakActions() {
  const { run, toast } = useRunner(KEYS)
  const { celebrate } = useCelebration()

  return {
    create: (payload: StreakPayload, frequency: StreakFrequency, weekdays: number[]) => run(() => createStreak(payload, frequency, weekdays)),

    /** Edita os dados; se a frequência mudou, cria uma nova versão a partir da data de vigência. */
    update: (item: StreakItem, payload: StreakPayload, schedule: { changed: boolean; effectiveFrom: ISODate; frequency: StreakFrequency; weekdays: number[] }) =>
      run(async () => {
        await updateStreak(item.streak.id, payload)
        if (schedule.changed) await addScheduleVersion(item.streak.id, schedule.effectiveFrom, schedule.frequency, schedule.weekdays)
        return true
      }),

    /** Marca ou desmarca um dia (hoje ou retroativo), validando o período e concedendo conquistas. */
    toggleDay: (item: StreakItem, date: ISODate, today: ISODate) => {
      const problem = checkInProblem(date, today, item.streak.start_date)
      if (problem) {
        toast(problem, 'error')
        return Promise.resolve(null)
      }
      const wasDone = item.checkins.has(date)
      return run(async () => {
        await setCheckin(item.streak.id, date, !wasDone)
        if (!wasDone) {
          const base = { start: item.streak.start_date, today, schedules: item.schedules, goalDays: item.streak.goal_days }
          const before = computeStats({ ...base, checkins: item.checkins })
          const after = computeStats({ ...base, checkins: new Set(item.checkins).add(date) })
          const fresh = milestonesReached(before.current, after.current).filter((m) => !item.achievements.some((a) => a.milestone === m))
          for (const milestone of fresh) {
            await awardAchievement(item.streak.id, milestone, today)
            celebrate({ emoji: item.streak.emoji, title: `${milestone} dias seguidos!`, text: item.streak.name })
          }
        }
        return !wasDone
      })
    },

    archive: (streak: Streak, archived: boolean) =>
      run(async () => {
        await setStreakArchived(streak.id, archived)
        toast(archived ? 'Constância arquivada. Todo o histórico foi preservado.' : 'Constância restaurada.')
        return true
      }),

    remove: (streak: Streak) =>
      run(async () => {
        await deleteStreak(streak.id)
        toast('Constância excluída definitivamente.')
        return true
      }),
  }
}
