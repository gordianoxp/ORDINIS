import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ColorDot } from '@/components/ui/ColorDot'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { addMonths, formatFullDate, formatMonthYear } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { normalize } from '@/features/tasks/lib/taskFilters'
import { CategoryBars, MonthlyChart } from '../components/Charts'
import { BudgetsTab, RecurringTab, SavingsTab } from '../components/FinanceTabs'
import { TransactionDialog } from '../components/TransactionDialog'
import { useBudgets, useFinCategories, useRecurringMaterializer, useSavingsEntries, useSavingsGoals, useTransactions } from '../hooks/useFinance'
import { budgetState, byCategory, formatCents, monthlySeries, pctChange, savingsProgress, summarize } from '../lib/financeStats'
import type { Transaction } from '../types'

type Tab = 'overview' | 'transactions' | 'budgets' | 'savings' | 'recurring'

function Delta({ value, goodWhenUp }: { value: number | null; goodWhenUp: boolean }) {
  if (value === null) return <span className="text-xs text-muted">sem mês anterior para comparar</span>
  const up = value >= 0
  const good = up === goodWhenUp
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs', value === 0 ? 'text-muted' : good ? 'text-success' : 'text-danger')}>
      {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
      {Math.abs(value)}% em relação ao mês anterior
    </span>
  )
}

export function FinancePage() {
  usePageTitle('Finanças')
  const { today } = useToday()
  const txQuery = useTransactions()
  const categories = useFinCategories().data ?? []
  const budgets = useBudgets().data ?? []
  const goals = useSavingsGoals().data ?? []
  const entries = useSavingsEntries().data ?? []
  useRecurringMaterializer(today)

  const [tab, setTab] = useState<Tab>('overview')
  const [month, setMonth] = useState(today.slice(0, 7))
  const [dialog, setDialog] = useState<{ open: boolean; tx: Transaction | null }>({ open: false, tx: null })
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all')
  const [filterCat, setFilterCat] = useState('all')
  const [query, setQuery] = useState('')

  const txs = txQuery.data ?? []
  const previous = addMonths(`${month}-01`, -1).slice(0, 7)
  const now = summarize(txs, month)
  const before = summarize(txs, previous)
  const monthTxs = txs.filter((t) => t.tx_date.slice(0, 7) === month)
  const listed = monthTxs.filter((t) => (filterType === 'all' || t.type === filterType) && (filterCat === 'all' || (filterCat === 'none' ? !t.category_id : t.category_id === filterCat)) && (!query || normalize(`${t.description} ${categories.find((c) => c.id === t.category_id)?.name ?? ''}`).includes(normalize(query))))
  const days = [...new Set(listed.map((t) => t.tx_date))].sort().reverse()
  const spentBy = new Map(byCategory(txs, month, 'expense').map((t) => [t.categoryId, t.total]))

  return (
    <div className="space-y-6">
      <PageHeader title="Finanças" description="Controle manual de receitas e despesas. Nada é conectado a bancos.">
        <Button onClick={() => setDialog({ open: true, tx: null })}><Plus className="size-4" aria-hidden="true" />Novo lançamento</Button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Seções de finanças" value={tab} onChange={setTab} options={[
          { value: 'overview', label: 'Visão geral' }, { value: 'transactions', label: 'Lançamentos' }, { value: 'budgets', label: 'Orçamentos' }, { value: 'savings', label: 'Metas de economia' }, { value: 'recurring', label: 'Recorrentes' },
        ]} />
        {(tab === 'overview' || tab === 'transactions' || tab === 'budgets') && (
          <div className="flex items-center gap-1">
            <IconButton label="Mês anterior" onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}><ChevronLeft className="size-5" aria-hidden="true" /></IconButton>
            <span aria-live="polite" className="min-w-36 text-center font-serif text-lg capitalize text-text">{formatMonthYear(`${month}-01`)}</span>
            <IconButton label="Próximo mês" onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}><ChevronRight className="size-5" aria-hidden="true" /></IconButton>
          </div>
        )}
      </div>

      {txQuery.isPending ? (
        <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando finanças…" /></div>
      ) : txQuery.isError ? (
        <Alert>Não foi possível carregar as finanças. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : tab === 'overview' ? (
        <div className="space-y-5">
          <section aria-label="Resumo do mês" className="grid gap-3 sm:grid-cols-3">
            <Card><p className="text-sm text-muted">Saldo do mês</p><p className={cn('font-serif text-3xl font-medium tabular-nums', now.balance < 0 ? 'text-danger' : 'text-text')}>{formatCents(now.balance)}</p><Delta value={pctChange(now.balance, before.balance)} goodWhenUp /></Card>
            <Card><p className="text-sm text-muted">Receitas</p><p className="font-serif text-3xl font-medium tabular-nums text-text">{formatCents(now.income)}</p><Delta value={pctChange(now.income, before.income)} goodWhenUp /></Card>
            <Card><p className="text-sm text-muted">Despesas</p><p className="font-serif text-3xl font-medium tabular-nums text-text">{formatCents(now.expense)}</p><Delta value={pctChange(now.expense, before.expense)} goodWhenUp={false} /></Card>
          </section>
          {txs.length === 0 && (
            <Card className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl" style={{ backgroundColor: 'color-mix(in srgb, var(--m-finance) 14%, var(--surface))' }}><Wallet className="size-7" style={{ color: 'var(--m-finance)' }} strokeWidth={1.5} aria-hidden="true" /></span>
              <p className="font-serif text-xl text-text">Registre o primeiro lançamento</p>
              <p className="max-w-sm text-sm text-muted">Com algumas receitas e despesas, o Ordinis calcula o saldo e mostra para onde o dinheiro vai.</p>
              <Button onClick={() => setDialog({ open: true, tx: null })}>Novo lançamento</Button>
            </Card>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><h2 className="mb-4 font-serif text-lg font-medium text-text">Evolução mensal</h2><MonthlyChart series={monthlySeries(txs, month, 6)} /></Card>
            <Card><h2 className="mb-4 font-serif text-lg font-medium text-text">Gastos por categoria</h2><CategoryBars totals={byCategory(txs, month, 'expense')} categories={categories} /></Card>
          </div>
          {(budgets.length > 0 || goals.some((g) => !g.archived_at)) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {budgets.length > 0 && (
                <Card>
                  <h2 className="mb-3 font-serif text-lg font-medium text-text">Limites de gasto</h2>
                  <ul className="space-y-2 text-sm">
                    {budgets.map((b) => { const st = budgetState(spentBy.get(b.category_id) ?? 0, b.monthly_limit); return (
                      <li key={b.id} className="flex justify-between gap-3"><span className="text-text">{categories.find((c) => c.id === b.category_id)?.name}</span><span className={cn('tabular-nums', st.state === 'over' ? 'font-medium text-danger' : st.state === 'warning' ? 'text-text' : 'text-muted')}>{st.percent}% do limite</span></li>
                    ) })}
                  </ul>
                </Card>
              )}
              {goals.some((g) => !g.archived_at) && (
                <Card>
                  <h2 className="mb-3 font-serif text-lg font-medium text-text">Objetivos de economia</h2>
                  <ul className="space-y-2 text-sm">
                    {goals.filter((g) => !g.archived_at).map((g) => <li key={g.id} className="flex justify-between gap-3"><span className="text-text">{g.name}</span><span className="tabular-nums text-muted">{savingsProgress(g.target_amount, entries.filter((e) => e.goal_id === g.id)).percent}%</span></li>)}
                  </ul>
                </Card>
              )}
            </div>
          )}
        </div>
      ) : tab === 'transactions' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Input type="search" aria-label="Buscar lançamentos" placeholder="Buscar" className="max-w-52" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Select aria-label="Tipo" className="w-auto" value={filterType} onChange={(e) => setFilterType(e.target.value as typeof filterType)}><option value="all">Receitas e despesas</option><option value="income">Só receitas</option><option value="expense">Só despesas</option></Select>
            <Select aria-label="Categoria" className="w-auto" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}><option value="all">Todas as categorias</option><option value="none">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </div>
          {days.length === 0 ? (
            <Card><p className="text-sm text-muted">{monthTxs.length === 0 ? 'Nenhum lançamento neste mês.' : 'Nenhum lançamento corresponde aos filtros.'}</p></Card>
          ) : days.map((day) => (
            <section key={day} aria-label={formatFullDate(day)}>
              <h2 className="mb-2 font-serif text-base font-medium capitalize text-text">{formatFullDate(day)}</h2>
              <Card className="divide-y divide-border p-0 sm:p-0">
                {listed.filter((t) => t.tx_date === day).map((t) => {
                  const cat = categories.find((c) => c.id === t.category_id)
                  return (
                    <button key={t.id} type="button" onClick={() => setDialog({ open: true, tx: t })} className="flex w-full items-center gap-3 px-4 py-3 text-left first:rounded-t-xl last:rounded-b-xl hover:bg-surface-muted/60">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-text">{t.description || cat?.name || (t.type === 'income' ? 'Receita' : 'Despesa')}</span>
                        <span className="flex items-center gap-1.5 text-xs text-muted">{cat && <ColorDot color={cat.color} />}{cat?.name ?? 'Sem categoria'}{t.recurring_id ? ' · recorrente' : ''}</span>
                      </span>
                      <span className={cn('tabular-nums', t.type === 'income' ? 'text-success' : 'text-text')}>{t.type === 'income' ? '+' : '−'}{formatCents(Math.round(t.amount * 100))}</span>
                    </button>
                  )
                })}
              </Card>
            </section>
          ))}
        </div>
      ) : tab === 'budgets' ? <BudgetsTab month={month} /> : tab === 'savings' ? <SavingsTab today={today} /> : <RecurringTab />}

      <TransactionDialog open={dialog.open} tx={dialog.tx} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
    </div>
  )
}
