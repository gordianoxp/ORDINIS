import { WEEKDAY_SHORT } from './dates'

/** "Todos os dias" ou "seg, qua, sex". */
export function describeWeekdays(frequency: 'daily' | 'weekdays', weekdays: number[]): string {
  if (frequency === 'daily') return 'Todos os dias'
  return [...weekdays].sort((a, b) => a - b).map((d) => WEEKDAY_SHORT[d]).join(', ')
}
