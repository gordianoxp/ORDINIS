import { useEffect, useRef } from 'react'
import { restoreRow, softDelete } from '@/lib/crud'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import { missingRecurring } from '../lib/financeStats'
import {
  addSavingsEntry, archiveSavingsGoal, createFinCategory, createRecurring, createTransaction, deleteBudget, deleteFinCategory,
  deleteRecurring, deleteSavingsEntry, deleteSavingsGoal, insertGenerated, listBudgets, listFinCategories, listRecurring,
  listRecurringKeys, listSavingsEntries, listSavingsGoals, listTransactions, saveBudget, saveSavingsGoal, updateRecurring,
  updateTransaction, type RecurringPayload, type TxPayload,
} from '../services/financeService'
import type { Budget, FinCategory, Recurring, SavingsGoal, Transaction } from '../types'

const KEYS = [['fin-categories'], ['fin-transactions'], ['fin-recurring'], ['fin-budgets'], ['fin-savings-goals'], ['fin-savings-entries']] as const

export const useFinCategories = () => useOwnedQuery(['fin-categories'], listFinCategories)
export const useTransactions = () => useOwnedQuery(['fin-transactions'], listTransactions)
export const useRecurring = () => useOwnedQuery(['fin-recurring'], listRecurring)
export const useBudgets = () => useOwnedQuery(['fin-budgets'], listBudgets)
export const useSavingsGoals = () => useOwnedQuery(['fin-savings-goals'], listSavingsGoals)
export const useSavingsEntries = () => useOwnedQuery(['fin-savings-entries'], listSavingsEntries)

/** Gera, uma vez por abertura, os lançamentos recorrentes que já venceram. */
export function useRecurringMaterializer(today: string) {
  const rules = useRecurring()
  const { run } = useRunner([['fin-transactions']])
  const done = useRef<string>('')

  useEffect(() => {
    if (!rules.data || rules.data.length === 0) return
    const signature = `${today}|${rules.data.map((r) => `${r.id}${r.active}${r.end_date}${r.start_date}`).join(',')}`
    if (done.current === signature) return
    done.current = signature
    void run(async () => {
      const existing = await listRecurringKeys()
      const missing = missingRecurring(rules.data, existing, today)
      return missing.length ? insertGenerated(missing) : 0
    })
  }, [rules.data, today, run])
}

export function useFinanceActions() {
  const { run, toast } = useRunner(KEYS)
  return {
    createCategory: (type: 'income' | 'expense', name: string, color: FinCategory['color']) => run(() => createFinCategory(type, name, color)),
    deleteCategory: (id: string) => run(() => deleteFinCategory(id)),

    saveTransaction: (tx: Transaction | null, payload: TxPayload) => run(async () => (tx ? updateTransaction(tx.id, payload) : createTransaction(payload).then(() => undefined))),
    removeTransaction: (tx: Transaction) =>
      run(async () => {
        await softDelete('fin_transactions', tx.id)
        toast('Lançamento excluído.', 'success', { label: 'Desfazer', onClick: () => void restoreRow('fin_transactions', tx.id).then(() => run(async () => true)) })
        return true
      }),

    /** Cria a regra recorrente e já gera os lançamentos devidos até hoje. */
    createRecurring: (payload: RecurringPayload, today: string) =>
      run(async () => {
        const rule = await createRecurring(payload)
        const missing = missingRecurring([rule], [], today)
        if (missing.length) await insertGenerated(missing)
        return rule
      }),
    toggleRecurring: (rule: Recurring) => run(() => updateRecurring(rule.id, { active: !rule.active })),
    removeRecurring: (rule: Recurring) => run(() => deleteRecurring(rule.id)),

    saveBudget: (existing: Budget | undefined, categoryId: string, limit: number) => run(() => saveBudget(existing, categoryId, limit)),
    removeBudget: (id: string) => run(() => deleteBudget(id)),

    saveGoal: (goal: SavingsGoal | null, payload: { name: string; target_amount: number; target_date: string | null }) => run(() => saveSavingsGoal(goal?.id ?? null, payload)),
    archiveGoal: (goal: SavingsGoal, archived: boolean) => run(() => archiveSavingsGoal(goal.id, archived)),
    removeGoal: (goal: SavingsGoal) => run(() => deleteSavingsGoal(goal.id)),
    addEntry: (goalId: string, amount: number, date: string, note: string) => run(() => addSavingsEntry(goalId, amount, date, note)),
    removeEntry: (id: string) => run(() => deleteSavingsEntry(id)),
  }
}
