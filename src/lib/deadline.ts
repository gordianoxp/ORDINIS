import { diffDays, type ISODate } from './dates'

export type DeadlineInfo = { label: string; late: boolean; days: number | null }

/** "Faltam 12 dias", "Vence hoje", "Atrasado há 3 dias" ou "Sem prazo". */
export function deadlineInfo(due: ISODate | null | undefined, today: ISODate, finished = false): DeadlineInfo {
  if (!due) return { label: 'Sem prazo', late: false, days: null }
  const days = diffDays(due, today)
  if (finished) return { label: 'Concluído', late: false, days }
  if (days === 0) return { label: 'Vence hoje', late: false, days }
  if (days === 1) return { label: 'Vence amanhã', late: false, days }
  if (days > 1) return { label: `Faltam ${days} dias`, late: false, days }
  return { label: days === -1 ? 'Atrasado há 1 dia' : `Atrasado há ${-days} dias`, late: true, days }
}
