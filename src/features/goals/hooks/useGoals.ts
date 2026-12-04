import { useMemo } from 'react'
import { restoreRow, softDelete } from '@/lib/crud'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import type { Habit } from '@/features/habits/types'
import type { Task } from '@/features/tasks/types'
import { goalProgress, type Progress } from '../lib/progress'
import { addMilestone, createGoal, linkHabitToGoal, linkTaskToGoal, listGoals, listMilestones, removeMilestone, renameMilestone, setMilestoneDone, updateGoal, type GoalPayload } from '../services/goalsService'
import type { Goal, GoalStatus, Milestone } from '../types'

const KEYS = [['goals'], ['goal-milestones'], ['tasks'], ['habits']] as const

export const useGoals = () => useOwnedQuery(['goals'], listGoals)
export const useMilestones = () => useOwnedQuery(['goal-milestones'], listMilestones)

export function progressFor(goal: Goal, milestones: Milestone[], tasks: Task[]): Progress {
  const own = milestones.filter((m) => m.goal_id === goal.id)
  const linked = tasks.filter((t) => t.goal_id === goal.id)
  return goalProgress({
    manual: goal.progress,
    finished: goal.status === 'done',
    milestonesDone: own.filter((m) => m.done).length,
    milestonesTotal: own.length,
    tasksDone: linked.filter((t) => t.status === 'done').length,
    tasksTotal: linked.length,
  })
}

export function useGoalActions() {
  const { run, toast } = useRunner(KEYS)
  return {
    save: (goal: Goal | null, payload: GoalPayload) =>
      run(async () => {
        if (goal) {
          await updateGoal(goal.id, payload)
          return goal.id
        }
        return (await createGoal(payload)).id
      }),
    setStatus: (goal: Goal, status: GoalStatus) =>
      run(async () => {
        await updateGoal(goal.id, { status })
        toast(status === 'done' ? 'Objetivo concluído. Parabéns!' : status === 'archived' ? 'Objetivo arquivado.' : 'Objetivo reaberto.')
        return true
      }),
    saveNotes: (goal: Goal, notes: string) => run(() => updateGoal(goal.id, { notes })),
    remove: (goal: Goal) =>
      run(async () => {
        await softDelete('goals', goal.id)
        toast('Objetivo excluído.', 'success', { label: 'Desfazer', onClick: () => void restoreRow('goals', goal.id).then(() => run(async () => true)) })
        return true
      }),
    addMilestone: (goalId: string, title: string, position: number) => run(() => addMilestone(goalId, title, position)),
    toggleMilestone: (m: Milestone) => run(() => setMilestoneDone(m.id, !m.done)),
    renameMilestone: (id: string, title: string) => run(() => renameMilestone(id, title)),
    removeMilestone: (id: string) => run(() => removeMilestone(id)),
    linkTask: (task: Task, goalId: string | null) => run(() => linkTaskToGoal(task.id, goalId)),
    linkHabit: (habit: Habit, goalId: string | null) => run(() => linkHabitToGoal(habit.id, goalId)),
  }
}

/** Marcos e tarefas de um objetivo, já separados. */
export function useGoalParts(goalId: string | undefined, milestones: Milestone[], tasks: Task[], habits: Habit[]) {
  return useMemo(
    () => ({
      milestones: milestones.filter((m) => m.goal_id === goalId),
      tasks: tasks.filter((t) => t.goal_id === goalId),
      habits: habits.filter((h) => h.goal_id === goalId && !h.deleted_at),
    }),
    [goalId, milestones, tasks, habits],
  )
}
