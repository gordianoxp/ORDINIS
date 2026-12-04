import { supabase } from '@/lib/supabase'
import { AppError } from '@/features/auth/services/authService'
import type { Budget, FinCategory, Recurring, SavingsEntry, SavingsGoal, Transaction } from '../types'

const UNIQUE = '23505'
const must = <T>(res: { data: T | null; error: unknown }): T => {
  if (res.error) throw res.error
  return res.data as T
}

export type TxPayload = Pick<Transaction, 'type' | 'amount' | 'tx_date' | 'category_id' | 'description'>
export type RecurringPayload = Pick<Recurring, 'type' | 'amount' | 'description' | 'category_id' | 'frequency' | 'start_date' | 'end_date'>

export const listFinCategories = async (): Promise<FinCategory[]> => must(await supabase.from('fin_categories').select('*').order('name'))
export const listTransactions = async (): Promise<Transaction[]> =>
  must(await supabase.from('fin_transactions').select('*').is('deleted_at', null).order('tx_date', { ascending: false }).limit(5000))
export const listRecurring = async (): Promise<Recurring[]> => must(await supabase.from('fin_recurring').select('*').order('created_at', { ascending: true }))
export const listBudgets = async (): Promise<Budget[]> => must(await supabase.from('fin_budgets').select('*'))
export const listSavingsGoals = async (): Promise<SavingsGoal[]> => must(await supabase.from('fin_savings_goals').select('*').order('created_at', { ascending: true }))
export const listSavingsEntries = async (): Promise<SavingsEntry[]> => must(await supabase.from('fin_savings_entries').select('*').order('entry_date', { ascending: true }).limit(5000))

/** Datas já geradas por regras recorrentes, inclusive lançamentos excluídos (para não recriá-los). */
export async function listRecurringKeys(): Promise<{ recurring_id: string | null; tx_date: string }[]> {
  const rows = must(await supabase.from('fin_transactions').select('recurring_id, tx_date').not('recurring_id', 'is', null).limit(20000))
  return rows.map((r) => ({ recurring_id: r.recurring_id, tx_date: r.tx_date }))
}

export async function createFinCategory(type: 'income' | 'expense', name: string, color: FinCategory['color']): Promise<FinCategory> {
  const { data, error } = await supabase.from('fin_categories').insert({ type, name: name.trim(), color }).select('*').single()
  if (error) {
    if (error.code === UNIQUE) throw new AppError('Já existe uma categoria com esse nome.')
    throw error
  }
  return data
}
export async function deleteFinCategory(id: string): Promise<void> {
  const { error } = await supabase.from('fin_categories').delete().eq('id', id)
  if (error) throw error
}

export async function createTransaction(payload: TxPayload): Promise<Transaction> {
  return must(await supabase.from('fin_transactions').insert(payload).select('*').single())
}
export async function updateTransaction(id: string, payload: TxPayload): Promise<void> {
  const { error } = await supabase.from('fin_transactions').update(payload).eq('id', id)
  if (error) throw error
}

export async function createRecurring(payload: RecurringPayload): Promise<Recurring> {
  return must(await supabase.from('fin_recurring').insert(payload).select('*').single())
}
export async function updateRecurring(id: string, patch: Partial<RecurringPayload> & { active?: boolean }): Promise<void> {
  const { error } = await supabase.from('fin_recurring').update(patch).eq('id', id)
  if (error) throw error
}
export async function deleteRecurring(id: string): Promise<void> {
  const { error } = await supabase.from('fin_recurring').delete().eq('id', id)
  if (error) throw error
}

/** Gera os lançamentos recorrentes que faltam; duplicatas (outro aparelho) são ignoradas. */
export async function insertGenerated(rows: { rule: Recurring; date: string }[]): Promise<number> {
  let inserted = 0
  for (const { rule, date } of rows) {
    const { error } = await supabase.from('fin_transactions').insert({
      type: rule.type, amount: rule.amount, tx_date: date, category_id: rule.category_id, description: rule.description, recurring_id: rule.id,
    })
    if (!error) inserted++
    else if (error.code !== UNIQUE) throw error
  }
  return inserted
}

export async function saveBudget(existing: Budget | undefined, categoryId: string, limit: number): Promise<void> {
  const { error } = existing
    ? await supabase.from('fin_budgets').update({ monthly_limit: limit }).eq('id', existing.id)
    : await supabase.from('fin_budgets').insert({ category_id: categoryId, monthly_limit: limit })
  if (error) throw error
}
export async function deleteBudget(id: string): Promise<void> {
  const { error } = await supabase.from('fin_budgets').delete().eq('id', id)
  if (error) throw error
}

export async function saveSavingsGoal(id: string | null, payload: { name: string; target_amount: number; target_date: string | null }): Promise<void> {
  const { error } = id ? await supabase.from('fin_savings_goals').update(payload).eq('id', id) : await supabase.from('fin_savings_goals').insert(payload)
  if (error) throw error
}
export async function archiveSavingsGoal(id: string, archived: boolean): Promise<void> {
  const { error } = await supabase.from('fin_savings_goals').update({ archived_at: archived ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}
export async function deleteSavingsGoal(id: string): Promise<void> {
  const { error } = await supabase.from('fin_savings_goals').delete().eq('id', id)
  if (error) throw error
}
export async function addSavingsEntry(goalId: string, amount: number, date: string, note: string): Promise<void> {
  const { error } = await supabase.from('fin_savings_entries').insert({ goal_id: goalId, amount, entry_date: date, note })
  if (error) throw error
}
export async function deleteSavingsEntry(id: string): Promise<void> {
  const { error } = await supabase.from('fin_savings_entries').delete().eq('id', id)
  if (error) throw error
}
