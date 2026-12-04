import { useState } from 'react'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { Select } from '@/components/ui/Select'
import { formatNumericDate, type ISODate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { useBudgets, useFinCategories, useFinanceActions, useRecurring, useSavingsEntries, useSavingsGoals, useTransactions } from '../hooks/useFinance'
import { budgetState, byCategory, formatCents, formatMoney, monthOf, parseMoney, savingsProgress } from '../lib/financeStats'
import { FREQ_LABEL, TX_LABEL, type SavingsGoal } from '../types'

/* ------------------------------------------------------------- Orçamentos */
export function BudgetsTab({ month }: { month: string }) {
  const categories = (useFinCategories().data ?? []).filter((c) => c.type === 'expense')
  const budgets = useBudgets().data ?? []
  const txs = useTransactions().data ?? []
  const actions = useFinanceActions()
  const [categoryId, setCategoryId] = useState('')
  const [limit, setLimit] = useState('')
  const [error, setError] = useState<string>()
  const spent = new Map(byCategory(txs, month, 'expense').map((t) => [t.categoryId, t.total]))
  const free = categories.filter((c) => !budgets.some((b) => b.category_id === c.id))

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Defina quanto pretende gastar por mês em cada categoria. Você vê o andamento do mês selecionado.</p>
      <Card className="p-3 sm:p-4">
        {budgets.length === 0 && <p className="px-2 py-2 text-sm text-muted">Nenhum limite definido ainda.</p>}
        <ul className="space-y-4">
          {budgets.map((b) => {
            const cat = categories.find((c) => c.id === b.category_id)
            const st = budgetState(spent.get(b.category_id) ?? 0, b.monthly_limit)
            return (
              <li key={b.id} className="px-2">
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-text">{cat?.name ?? 'Categoria'}</span>
                  <span className="flex items-center gap-1">
                    <span className={cn('text-sm tabular-nums', st.state === 'over' ? 'font-medium text-danger' : 'text-muted')}>{formatCents(st.spent)} de {formatMoney(b.monthly_limit)}</span>
                    <IconButton label={`Remover limite de ${cat?.name ?? 'categoria'}`} className="size-8" onClick={() => void actions.removeBudget(b.id)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
                  </span>
                </div>
                <div role="progressbar" aria-label={`Orçamento de ${cat?.name ?? 'categoria'}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(st.percent, 100)} className="h-2 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(st.percent, 100)}%`, backgroundColor: st.state === 'over' ? 'var(--danger)' : st.state === 'warning' ? 'var(--c-amber)' : 'var(--success)' }} />
                </div>
                {st.state !== 'ok' && <p className={cn('mt-1 text-xs', st.state === 'over' ? 'text-danger' : 'text-muted')}>{st.state === 'over' ? 'Limite ultrapassado.' : 'Você já usou mais de 80% do limite.'}</p>}
              </li>
            )
          })}
        </ul>
      </Card>
      {free.length > 0 ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            const value = parseMoney(limit)
            if (!categoryId || value === null) return setError('Escolha a categoria e um limite maior que zero.')
            setError(undefined)
            if ((await actions.saveBudget(undefined, categoryId, value)) !== null) { setLimit(''); setCategoryId('') }
          }}
        >
          <Field label="Categoria"><Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">Escolher…</option>{free.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Limite mensal (R$)" error={error}><Input inputMode="decimal" placeholder="0,00" value={limit} onChange={(e) => setLimit(e.target.value)} /></Field>
          <Button type="submit"><Plus className="size-4" aria-hidden="true" />Definir limite</Button>
        </form>
      ) : (
        categories.length === 0 && <p className="text-sm text-muted">Crie categorias de despesa ao registrar lançamentos para poder definir limites.</p>
      )}
    </div>
  )
}

/* ------------------------------------------------------ Metas de economia */
export function SavingsTab({ today }: { today: ISODate }) {
  const goals = useSavingsGoals().data ?? []
  const entries = useSavingsEntries().data ?? []
  const actions = useFinanceActions()
  const [dialog, setDialog] = useState<{ open: boolean; goal: SavingsGoal | null }>({ open: false, goal: null })
  const [showArchived, setShowArchived] = useState(false)
  const shown = goals.filter((g) => Boolean(g.archived_at) === showArchived)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Reserve dinheiro para um objetivo e registre cada aporte.</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setShowArchived((v) => !v)}>{showArchived ? 'Ver ativas' : 'Ver arquivadas'}</Button>
          <Button onClick={() => setDialog({ open: true, goal: null })}><Plus className="size-4" aria-hidden="true" />Nova meta</Button>
        </div>
      </div>
      {shown.length === 0 && <Card><p className="text-sm text-muted">{showArchived ? 'Nenhuma meta arquivada.' : 'Nenhuma meta de economia ainda. Que tal começar por uma reserva de emergência ou uma viagem?'}</p></Card>}
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.map((goal) => (
          <SavingsCard key={goal.id} goal={goal} entries={entries.filter((e) => e.goal_id === goal.id)} today={today} onEdit={() => setDialog({ open: true, goal })} actions={actions} />
        ))}
      </ul>
      <SavingsDialog state={dialog} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
    </div>
  )
}

function SavingsCard({ goal, entries, today, onEdit, actions }: { goal: SavingsGoal; entries: { id: string; amount: number; entry_date: string; note: string }[]; today: ISODate; onEdit: () => void; actions: ReturnType<typeof useFinanceActions> }) {
  const p = savingsProgress(goal.target_amount, entries)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()
  const add = async (sign: 1 | -1) => {
    const amount = parseMoney(value)
    if (amount === null) return setError('Informe um valor maior que zero.')
    setError(undefined)
    if ((await actions.addEntry(goal.id, sign * amount, today, '')) !== null) setValue('')
  }
  return (
    <li className="space-y-4 card-surface rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-4">
        <ProgressRing value={p.percent} size={64} stroke={6} color="var(--m-finance)" label={`Progresso: ${goal.name}`}><span className="text-sm font-medium tabular-nums text-text">{p.percent}%</span></ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-lg font-medium leading-snug text-text">{goal.name}</p>
          <p className="text-sm tabular-nums text-muted">{formatCents(p.saved)} de {formatMoney(goal.target_amount)}</p>
          {goal.target_date && <p className="text-xs text-muted">Até {formatNumericDate(goal.target_date)}</p>}
        </div>
        <div className="flex">
          <IconButton label={`Editar meta ${goal.name}`} onClick={onEdit}><Pencil className="size-4" aria-hidden="true" /></IconButton>
          <IconButton label={goal.archived_at ? `Reativar meta ${goal.name}` : `Arquivar meta ${goal.name}`} onClick={() => void actions.archiveGoal(goal, !goal.archived_at)}>
            {goal.archived_at ? <ArchiveRestore className="size-4" aria-hidden="true" /> : <Archive className="size-4" aria-hidden="true" />}
          </IconButton>
        </div>
      </div>
      {!goal.archived_at && (
        <div>
          <div className="flex gap-2">
            <Input aria-label={`Valor para ${goal.name}`} inputMode="decimal" placeholder="Valor (R$)" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={error ? true : undefined} />
            <Button variant="secondary" onClick={() => void add(1)}>Guardar</Button>
            <Button variant="ghost" onClick={() => void add(-1)}>Retirar</Button>
          </div>
          {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
        </div>
      )}
      {entries.length > 0 && (
        <ul className="max-h-32 divide-y divide-border overflow-y-auto text-sm">
          {[...entries].reverse().slice(0, 8).map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className="text-muted">{formatNumericDate(e.entry_date)}</span>
              <span className={cn('tabular-nums', e.amount < 0 ? 'text-danger' : 'text-text')}>{e.amount < 0 ? '−' : '+'}{formatMoney(Math.abs(e.amount))}</span>
              <IconButton label="Remover este registro" className="size-7" onClick={() => void actions.removeEntry(e.id)}><Trash2 className="size-3.5" aria-hidden="true" /></IconButton>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function SavingsDialog({ state, onClose }: { state: { open: boolean; goal: SavingsGoal | null }; onClose: () => void }) {
  const actions = useFinanceActions()
  return (
    <Dialog open={state.open} onClose={onClose} title={state.goal ? 'Editar meta' : 'Nova meta de economia'}>
      <SavingsForm goal={state.goal} onClose={onClose} actions={actions} />
    </Dialog>
  )
}

function SavingsForm({ goal, onClose, actions }: { goal: SavingsGoal | null; onClose: () => void; actions: ReturnType<typeof useFinanceActions> }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? String(goal.target_amount).replace('.', ',') : '')
  const [date, setDate] = useState(goal?.target_date ?? '')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const value = parseMoney(target)
        if (!name.trim()) return setError('Dê um nome à meta.')
        if (value === null) return setError('Informe um valor alvo maior que zero.')
        setError(undefined)
        setBusy(true)
        const ok = await actions.saveGoal(goal, { name: name.trim(), target_amount: value, target_date: date || null })
        setBusy(false)
        if (ok !== null) onClose()
      }}
    >
      <Field label="Nome"><Input autoFocus autoComplete="off" maxLength={120} placeholder="Ex.: Viagem" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor alvo (R$)"><Input inputMode="decimal" placeholder="0,00" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <Field label="Data alvo" hint="Opcional."><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        {goal ? <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={async () => { if ((await actions.removeGoal(goal)) !== null) onClose() }}>Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}

/* --------------------------------------------------------------- Recorrentes */
export function RecurringTab() {
  const rules = useRecurring().data ?? []
  const categories = useFinCategories().data ?? []
  const actions = useFinanceActions()
  const [confirm, setConfirm] = useState<string | null>(null)
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Despesas e receitas que se repetem são lançadas automaticamente na data. Para criar uma, marque “Repetir automaticamente” em um novo lançamento.</p>
      <Card className="p-3 sm:p-4">
        {rules.length === 0 && <p className="px-2 py-2 text-sm text-muted">Nenhum lançamento recorrente.</p>}
        <ul className="divide-y divide-border">
          {rules.map((r) => (
            <li key={r.id} className={cn('flex flex-wrap items-center gap-3 px-2 py-3', !r.active && 'opacity-60')}>
              <span className="min-w-0 flex-1">
                <span className="block text-text">{r.description || categories.find((c) => c.id === r.category_id)?.name || TX_LABEL[r.type]}</span>
                <span className="text-xs text-muted">{TX_LABEL[r.type]} · {FREQ_LABEL[r.frequency]} · desde {formatNumericDate(r.start_date)}{r.end_date ? ` até ${formatNumericDate(r.end_date)}` : ''}</span>
              </span>
              <span className={cn('tabular-nums', r.type === 'income' ? 'text-success' : 'text-text')}>{formatMoney(r.amount)}</span>
              <Button variant="secondary" onClick={() => void actions.toggleRecurring(r)}>{r.active ? 'Pausar' : 'Retomar'}</Button>
              {confirm === r.id ? (
                <Button variant="danger" onClick={() => void actions.removeRecurring(r).then(() => setConfirm(null))}>Confirmar</Button>
              ) : (
                <IconButton label="Excluir regra recorrente" onClick={() => setConfirm(r.id)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
              )}
            </li>
          ))}
        </ul>
        {confirm && <p className="px-2 pt-2 text-xs text-muted">Excluir a regra não apaga os lançamentos que ela já gerou.</p>}
      </Card>
    </div>
  )
}

export { monthOf }
