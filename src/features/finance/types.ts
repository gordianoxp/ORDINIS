import type { Database } from '@/types/database.types'

type T = Database['public']['Tables']
export type FinCategory = T['fin_categories']['Row']
export type Transaction = T['fin_transactions']['Row']
export type Recurring = T['fin_recurring']['Row']
export type Budget = T['fin_budgets']['Row']
export type SavingsGoal = T['fin_savings_goals']['Row']
export type SavingsEntry = T['fin_savings_entries']['Row']
export type TxType = Transaction['type']
export const TX_LABEL: Record<TxType, string> = { income: 'Receita', expense: 'Despesa' }
export const FREQ_LABEL: Record<Recurring['frequency'], string> = { weekly: 'Toda semana', monthly: 'Todo mês', yearly: 'Todo ano' }
