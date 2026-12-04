import { addDays, addMonths, type ISODate } from '@/lib/dates'
import { occurrencesBetween } from '@/lib/recurrence'

/** Valores em centavos (inteiros) para somar sem erros de arredondamento. */
export const toCents = (value: number): number => Math.round(value * 100)

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatCents = (cents: number): string => brl.format(cents / 100)
export const formatMoney = (value: number): string => brl.format(value)

/** Aceita "1.234,56", "1234.56", "R$ 10,5", "12.5". Devolve null se inválido ou não positivo. */
export function parseMoney(input: string): number | null {
  let s = input.replace(/R\$|\s/g, '')
  if (s === '' || !/^[\d.,]+$/.test(s)) return null
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if ((s.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

export const monthOf = (iso: ISODate): string => iso.slice(0, 7)

type Tx = { type: 'income' | 'expense'; amount: number; tx_date: ISODate; category_id: string | null }

export type Summary = { income: number; expense: number; balance: number }

/** Receitas, despesas e saldo (em centavos) de um mês "AAAA-MM". */
export function summarize(txs: Tx[], month: string): Summary {
  let income = 0
  let expense = 0
  for (const tx of txs) {
    if (monthOf(tx.tx_date) !== month) continue
    if (tx.type === 'income') income += toCents(tx.amount)
    else expense += toCents(tx.amount)
  }
  return { income, expense, balance: income - expense }
}

export type CategoryTotal = { categoryId: string | null; total: number }

export function byCategory(txs: Tx[], month: string, type: 'income' | 'expense'): CategoryTotal[] {
  const totals = new Map<string | null, number>()
  for (const tx of txs) {
    if (tx.type !== type || monthOf(tx.tx_date) !== month) continue
    totals.set(tx.category_id, (totals.get(tx.category_id) ?? 0) + toCents(tx.amount))
  }
  return [...totals].map(([categoryId, total]) => ({ categoryId, total })).sort((a, b) => b.total - a.total)
}

export type MonthPoint = Summary & { month: string }

/** Últimos `count` meses até `endMonth` (inclusive), do mais antigo ao mais recente. */
export function monthlySeries(txs: Tx[], endMonth: string, count = 6): MonthPoint[] {
  return Array.from({ length: count }, (_, i) => {
    const month = monthOf(addMonths(`${endMonth}-01`, -(count - 1 - i)))
    return { month, ...summarize(txs, month) }
  })
}

/** Variação percentual (null quando não há base de comparação). */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / Math.abs(previous)) * 100)
}

export type BudgetState = { spent: number; limit: number; percent: number; state: 'ok' | 'warning' | 'over' }

export function budgetState(spentCents: number, limit: number): BudgetState {
  const limitCents = toCents(limit)
  const percent = limitCents > 0 ? Math.round((spentCents / limitCents) * 100) : 0
  return { spent: spentCents, limit: limitCents, percent, state: percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'ok' }
}

export function savingsProgress(target: number, entries: { amount: number }[]) {
  const saved = entries.reduce((sum, e) => sum + toCents(e.amount), 0)
  const targetCents = toCents(target)
  return { saved, target: targetCents, percent: targetCents > 0 ? Math.max(0, Math.min(100, Math.round((saved / targetCents) * 100))) : 0 }
}

type Rule = { id: string; frequency: 'weekly' | 'monthly' | 'yearly'; start_date: ISODate; end_date: ISODate | null; active: boolean }

/** Lançamentos recorrentes que já deveriam existir até hoje e ainda não foram gerados. */
export function missingRecurring<R extends Rule>(
  rules: R[],
  existing: { recurring_id: string | null; tx_date: ISODate }[],
  today: ISODate,
  limitPerRule = 120,
): { rule: R; date: ISODate }[] {
  const have = new Set(existing.filter((e) => e.recurring_id).map((e) => `${e.recurring_id}|${e.tx_date}`))
  const out: { rule: R; date: ISODate }[] = []
  for (const rule of rules) {
    if (!rule.active) continue
    const to = rule.end_date && rule.end_date < today ? rule.end_date : today
    const freq = rule.frequency === 'weekly' ? 'weekly' : rule.frequency === 'monthly' ? 'monthly' : 'yearly'
    const dates = occurrencesBetween(rule.start_date, { freq, interval: 1 }, rule.start_date, to, limitPerRule)
    for (const date of dates) if (!have.has(`${rule.id}|${date}`)) out.push({ rule, date })
  }
  return out
}

export const lastDayBefore = (iso: ISODate) => addDays(iso, -1)
