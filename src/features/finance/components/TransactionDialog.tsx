import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { useToday } from '@/lib/useToday'
import { useFinCategories, useFinanceActions } from '../hooks/useFinance'
import { parseMoney } from '../lib/financeStats'
import { txFormSchema, txToForm, type TxFormValues } from '../schemas/financeSchemas'
import { FREQ_LABEL, TX_LABEL, type Transaction } from '../types'

type Props = { open: boolean; tx?: Transaction | null; defaultType?: 'income' | 'expense'; onClose: () => void }

export function TransactionDialog({ open, tx = null, defaultType, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={tx ? 'Editar lançamento' : 'Novo lançamento'}>
      <Form tx={tx} defaultType={defaultType} onClose={onClose} />
    </Dialog>
  )
}

function Form({ tx, defaultType, onClose }: { tx: Transaction | null; defaultType?: 'income' | 'expense'; onClose: () => void }) {
  const { today } = useToday()
  const categories = useFinCategories().data ?? []
  const actions = useFinanceActions()
  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<TxFormValues>({
    resolver: zodResolver(txFormSchema),
    defaultValues: txToForm(tx, today, defaultType),
  })
  const type = watch('type')
  const categoryId = watch('categoryId')
  const repeat = watch('repeat')
  const options = categories.filter((c) => c.type === type)

  const onSubmit = handleSubmit(async (v) => {
    let category: string | null = v.categoryId === 'none' || !options.some((c) => c.id === v.categoryId) ? null : v.categoryId
    if (v.categoryId === 'new') {
      const created = await actions.createCategory(v.type, v.newCategoryName, v.type === 'income' ? 'green' : 'rose')
      if (!created) return
      category = created.id
    }
    const amount = parseMoney(v.amount) as number
    if (!tx && v.repeat) {
      const rule = await actions.createRecurring(
        { type: v.type, amount, description: v.description.trim(), category_id: category, frequency: v.frequency, start_date: v.date, end_date: v.endDate || null },
        today,
      )
      if (rule) onClose()
      return
    }
    const ok = await actions.saveTransaction(tx, { type: v.type, amount, tx_date: v.date, category_id: category, description: v.description.trim() })
    if (ok !== null) onClose()
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Controller control={control} name="type" render={({ field }) => (
        <Segmented label="Tipo" value={field.value} onChange={field.onChange} options={[{ value: 'expense', label: 'Despesa' }, { value: 'income', label: 'Receita' }]} />
      )} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor (R$)" error={errors.amount?.message}>
          <Input autoFocus inputMode="decimal" placeholder="0,00" autoComplete="off" {...register('amount')} />
        </Field>
        <Field label="Data" error={errors.date?.message}>
          <Input type="date" {...register('date')} />
        </Field>
      </div>
      <Field label="Categoria">
        <Select {...register('categoryId')}>
          <option value="none">Sem categoria</option>
          {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="new">+ Nova categoria…</option>
        </Select>
      </Field>
      {categoryId === 'new' && (
        <Field label="Nome da nova categoria" error={errors.newCategoryName?.message}>
          <Input autoComplete="off" maxLength={60} {...register('newCategoryName')} />
        </Field>
      )}
      <Field label="Descrição" error={errors.description?.message}>
        <Input autoComplete="off" placeholder="Opcional" maxLength={200} {...register('description')} />
      </Field>
      {!tx && (
        <div className="space-y-3">
          <label className="flex items-center gap-2.5 text-sm text-text">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" {...register('repeat')} />
            Repetir automaticamente ({TX_LABEL[type].toLowerCase()} recorrente)
          </label>
          {repeat && (
            <div className="grid gap-4 rounded-lg bg-surface-muted/60 p-3 sm:grid-cols-2">
              <Field label="Frequência">
                <Select {...register('frequency')}>
                  {(Object.keys(FREQ_LABEL) as (keyof typeof FREQ_LABEL)[]).map((f) => <option key={f} value={f}>{FREQ_LABEL[f]}</option>)}
                </Select>
              </Field>
              <Field label="Termina em" hint="Opcional." error={errors.endDate?.message}>
                <Input type="date" {...register('endDate')} />
              </Field>
            </div>
          )}
        </div>
      )}
      {tx?.recurring_id && <p className="text-xs text-muted">Este lançamento veio de uma regra recorrente; editar altera só este mês.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        {tx ? <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={async () => { if (await actions.removeTransaction(tx)) onClose() }}>Excluir</Button> : <span />}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>{tx ? 'Salvar' : 'Adicionar'}</Button>
        </div>
      </div>
    </form>
  )
}
