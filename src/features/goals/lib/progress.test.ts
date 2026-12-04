import { describe, expect, it } from 'vitest'
import { deadlineInfo } from '@/lib/deadline'
import { goalProgress, projectProgress } from './progress'

describe('goalProgress', () => {
  const base = { manual: 40, finished: false, milestonesDone: 0, milestonesTotal: 0, tasksDone: 0, tasksTotal: 0 }
  it('sem itens usa o valor manual', () => expect(goalProgress(base)).toMatchObject({ percent: 40, source: 'manual' }))
  it('mistura etapas e tarefas', () => {
    expect(goalProgress({ ...base, milestonesDone: 1, milestonesTotal: 2, tasksDone: 2, tasksTotal: 2 })).toMatchObject({ percent: 75, done: 3, total: 4, source: 'items' })
  })
  it('concluído vale 100%', () => expect(goalProgress({ ...base, finished: true }).percent).toBe(100))
  it('limita o valor manual entre 0 e 100', () => {
    expect(goalProgress({ ...base, manual: 180 }).percent).toBe(100)
    expect(goalProgress({ ...base, manual: -3 }).percent).toBe(0)
  })
})

describe('projectProgress', () => {
  it('sem itens é 0%', () => expect(projectProgress({ finished: false, stagesDone: 0, stagesTotal: 0, tasksDone: 0, tasksTotal: 0 }).percent).toBe(0))
  it('calcula etapas + tarefas', () => expect(projectProgress({ finished: false, stagesDone: 1, stagesTotal: 3, tasksDone: 2, tasksTotal: 3 }).percent).toBe(50))
  it('concluído vale 100%', () => expect(projectProgress({ finished: true, stagesDone: 0, stagesTotal: 2, tasksDone: 0, tasksTotal: 0 }).percent).toBe(100))
})

describe('deadlineInfo', () => {
  const today = '2026-11-20'
  it('sem prazo', () => expect(deadlineInfo(null, today).label).toBe('Sem prazo'))
  it('hoje, amanhã e futuro', () => {
    expect(deadlineInfo('2026-11-20', today).label).toBe('Vence hoje')
    expect(deadlineInfo('2026-11-21', today).label).toBe('Vence amanhã')
    expect(deadlineInfo('2026-12-01', today).label).toBe('Faltam 11 dias')
  })
  it('atrasado', () => {
    expect(deadlineInfo('2026-11-19', today)).toMatchObject({ label: 'Atrasado há 1 dia', late: true })
    expect(deadlineInfo('2026-11-10', today).label).toBe('Atrasado há 10 dias')
  })
  it('concluído não é atrasado', () => expect(deadlineInfo('2026-11-10', today, true).late).toBe(false))
})
