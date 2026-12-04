import { useMemo } from 'react'
import { useEvents } from '@/features/calendar/hooks/useEvents'
import { useHabitLogs, useHabits } from '@/features/habits/hooks/useHabits'
import { buildLogMaps } from '@/features/habits/lib/habitStats'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useRecurringMaterializer, useTransactions } from '@/features/finance/hooks/useFinance'
import { useGoals, useMilestones } from '@/features/goals/hooks/useGoals'
import { useProjects, useStages } from '@/features/projects/hooks/useProjects'
import { useStreakItems } from '@/features/streaks/hooks/useStreaks'
import { useTasks } from '@/features/tasks/hooks/useTasks'
import { safeTimezone } from '@/lib/date'
import { addDays } from '@/lib/dates'
import { useNow } from '@/lib/useNow'
import { toZoned } from '@/lib/zoned'
import { computeDashboard } from '../lib/dashboardData'

/** Dados reais do painel, calculados a partir de tarefas, calendário e hábitos. */
export function useDashboardData() {
  const { data: profile } = useProfile()
  const timeZone = safeTimezone(profile?.timezone)
  const now = useNow()
  const zoned = toZoned(now, timeZone)
  const today = zoned.date

  const tasks = useTasks()
  const events = useEvents()
  const habits = useHabits()
  const logs = useHabitLogs(addDays(today, -35), today)
  const streaks = useStreakItems()
  const goals = useGoals()
  const milestones = useMilestones()
  const projects = useProjects()
  const stages = useStages()
  const transactions = useTransactions()
  useRecurringMaterializer(today)

  const loading = tasks.isPending || events.isPending || habits.isPending || logs.isPending || streaks.loading || goals.isPending || milestones.isPending || projects.isPending || stages.isPending || transactions.isPending
  const failed = tasks.isError || events.isError || habits.isError || logs.isError || streaks.failed || goals.isError || milestones.isError || projects.isError || stages.isError || transactions.isError

  const data = useMemo(
    () =>
      computeDashboard({
        today,
        nowMinutes: zoned.minutes,
        timeZone,
        weekStartsOn: profile?.week_starts_on ?? 0,
        tasks: tasks.data ?? [],
        events: events.data ?? [],
        habits: habits.data ?? [],
        habitLogs: buildLogMaps(logs.data ?? []),
        streakItems: streaks.items,
        goals: goals.data,
        milestones: milestones.data,
        projects: projects.data,
        stages: stages.data,
        transactions: transactions.data,
      }),
    [today, zoned.minutes, timeZone, profile?.week_starts_on, tasks.data, events.data, habits.data, logs.data, streaks.items, goals.data, milestones.data, projects.data, stages.data, transactions.data],
  )

  return { data, loading, failed, now, timeZone, nowMinutes: zoned.minutes }
}
