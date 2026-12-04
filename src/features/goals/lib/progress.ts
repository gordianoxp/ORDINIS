export type Progress = {
  percent: number
  done: number
  total: number
  /** de onde vem o número: itens (etapas e tarefas) ou o valor informado manualmente */
  source: 'items' | 'manual'
}

/**
 * Progresso de um objetivo: (etapas concluídas + tarefas concluídas) / (etapas + tarefas).
 * Sem nenhum item, vale o percentual informado manualmente. Objetivo concluído = 100%.
 */
export function goalProgress(input: { manual: number; finished: boolean; milestonesDone: number; milestonesTotal: number; tasksDone: number; tasksTotal: number }): Progress {
  const total = input.milestonesTotal + input.tasksTotal
  const done = input.milestonesDone + input.tasksDone
  if (input.finished) return { percent: 100, done: total, total, source: total > 0 ? 'items' : 'manual' }
  if (total === 0) return { percent: Math.max(0, Math.min(100, Math.round(input.manual))), done: 0, total: 0, source: 'manual' }
  return { percent: Math.round((done / total) * 100), done, total, source: 'items' }
}

/** Progresso de um projeto: (etapas + tarefas concluídas) / (etapas + tarefas). Projeto concluído = 100%. */
export function projectProgress(input: { finished: boolean; stagesDone: number; stagesTotal: number; tasksDone: number; tasksTotal: number }): Progress {
  const total = input.stagesTotal + input.tasksTotal
  const done = input.stagesDone + input.tasksDone
  if (input.finished) return { percent: 100, done: total, total, source: 'items' }
  return { percent: total === 0 ? 0 : Math.round((done / total) * 100), done, total, source: 'items' }
}
