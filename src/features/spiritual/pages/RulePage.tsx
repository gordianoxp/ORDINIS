import { useMemo, useState } from 'react'
import { Pencil, Plus, ScrollText } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { CheckButton } from '@/components/ui/CheckButton'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { addDays, formatFullDate, formatDayMonth, weekday } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { ConfirmDialog, SpEmpty } from '../components/common'
import { useRuleItems, useRuleLogs, useSpiritualActions } from '../hooks/useSpiritual'
import { FREQUENCY_LABEL, KIND_LABEL, countRecent, frequencyText, isScheduledOn, todayEntries } from '../lib/rule'
import type { RuleFrequency, RuleKind, SpRuleItem } from '../types'

const DAY_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const DAY_NAME = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export function RulePage() {
  usePageTitle('Regra de vida')
  const { today, weekStartsOn } = useToday()
  const itemsQuery = useRuleItems()
  const logsQuery = useRuleLogs(today)
  const actions = useSpiritualActions()
  const [dialog, setDialog] = useState<{ open: boolean; item: SpRuleItem | null }>({ open: false, item: null })
  const [confirm, setConfirm] = useState<SpRuleItem | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data])
  const logs = useMemo(() => logsQuery.data ?? [], [logsQuery.data])
  const doneSet = useMemo(() => new Set(logs.map((l) => `${l.item_id}|${l.logged_on}`)), [logs])
  const entries = useMemo(() => todayEntries(items, logs, today, weekStartsOn), [items, logs, today, weekStartsOn])
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const last30 = Array.from({ length: 30 }, (_, i) => addDays(today, -i))

  const loading = itemsQuery.isPending || logsQuery.isPending

  return (
    <div className="space-y-6">
      <PageHeader title="Regra de vida" description="As práticas que você escolheu para ordenar a vida diante de Deus. Flexível e inteiramente sua.">
        <Button onClick={() => setDialog({ open: true, item: null })}><Plus className="size-4" aria-hidden="true" />Nova prática</Button>
      </PageHeader>

      {itemsQuery.isError || logsQuery.isError ? (
        <Alert>Não foi possível carregar a regra de vida. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
      ) : loading ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando…" /></div>
      ) : items.length === 0 ? (
        <SpEmpty icon={ScrollText} title="Sua regra de vida está vazia" text="Cadastre apenas o que você de fato deseja viver: uma oração, a Missa, uma leitura, uma penitência. Nada é imposto.">
          <Button onClick={() => setDialog({ open: true, item: null })}>Cadastrar a primeira prática</Button>
        </SpEmpty>
      ) : (
        <>
          <Card>
            <h2 className="font-serif text-xl font-medium text-text">Hoje</h2>
            <p className="mb-3 text-sm capitalize text-muted">{formatFullDate(today)}</p>
            {entries.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma prática prevista para hoje.</p>
            ) : (
              <ul className="divide-y divide-border">
                {entries.map(({ item, mode, done }) => (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <CheckButton checked={done} label={`${item.title}: ${done ? 'feito' : 'a fazer'}`} color="#b89a55" onChange={(v) => void actions.setRuleLog(item.id, today, v)} />
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-text', done && 'text-muted line-through decoration-gold/50')}>{item.title}</p>
                      <p className="text-xs text-muted">{[KIND_LABEL[item.kind], item.time_of_day?.slice(0, 5), mode === 'flexible' ? FREQUENCY_LABEL[item.frequency].toLowerCase() : null].filter(Boolean).join(' · ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <section aria-label="Todas as práticas" className="space-y-3">
            <h2 className="font-serif text-xl font-medium text-text">Suas práticas</h2>
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Card className={cn('p-4 sm:p-4', !item.active && 'opacity-60')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-serif text-lg text-text">{item.title}{!item.active && <span className="ml-2 text-xs font-sans text-muted">(pausada)</span>}</p>
                        <p className="text-xs text-muted">{[KIND_LABEL[item.kind], frequencyText(item), item.time_of_day?.slice(0, 5)].filter(Boolean).join(' · ')}</p>
                        {item.notes && <p className="mt-1 text-sm text-muted">{item.notes}</p>}
                      </div>
                      <IconButton label={`Editar ${item.title}`} onClick={() => setDialog({ open: true, item })}><Pencil className="size-4" aria-hidden="true" /></IconButton>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex gap-1" role="group" aria-label={`Últimos 7 dias de ${item.title}`}>
                        {last7.map((date) => {
                          const done = doneSet.has(`${item.id}|${date}`)
                          const scheduled = isScheduledOn(item, date) || item.frequency === 'weekly' || item.frequency === 'monthly'
                          return (
                            <button
                              key={date}
                              type="button"
                              aria-pressed={done}
                              aria-label={`${DAY_NAME[weekday(date)]}, ${formatDayMonth(date)}: ${done ? 'feito' : 'não registrado'}`}
                              onClick={() => void actions.setRuleLog(item.id, date, !done)}
                              className={cn('flex size-7 items-center justify-center rounded-md border text-xs transition-colors', done ? 'border-gold/60 bg-gold/25 text-text' : scheduled ? 'border-border text-muted hover:text-text' : 'border-transparent text-muted/40 hover:text-muted', date === today && 'ring-1 ring-gold/50')}
                            >
                              {DAY_LETTER[weekday(date)]}
                            </button>
                          )
                        })}
                      </div>
                      <span className="text-xs text-muted">{countRecent(logs, item.id, today, 30)} registros em 30 dias</span>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Histórico">
            <Button variant="ghost" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>{showHistory ? 'Ocultar histórico' : 'Ver histórico dos últimos 30 dias'}</Button>
            {showHistory && (
              <Card className="mt-3">
                <ul className="divide-y divide-border">
                  {last30.map((date) => {
                    const done = items.filter((i) => doneSet.has(`${i.id}|${date}`))
                    return (
                      <li key={date} className="flex items-start gap-4 py-2 text-sm">
                        <span className="w-24 shrink-0 capitalize text-muted">{DAY_NAME[weekday(date)]}, {formatDayMonth(date)}</span>
                        <span className={cn('min-w-0', done.length === 0 && 'text-muted/60')}>{done.length === 0 ? '—' : done.map((i) => i.title).join(', ')}</span>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )}
          </section>
        </>
      )}

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, item: null })} title={dialog.item ? 'Editar prática' : 'Nova prática'} size="lg">
        <RuleForm
          item={dialog.item}
          nextOrder={items.length}
          onClose={() => setDialog({ open: false, item: null })}
          onDelete={dialog.item ? () => { const i = dialog.item; setDialog({ open: false, item: null }); setConfirm(i) } : undefined}
        />
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir prática?" message="A prática e todo o seu histórico de registros serão removidos. Se preferir apenas parar por um tempo, edite-a e desative." onConfirm={() => (confirm ? actions.deleteRuleItem(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </div>
  )
}

function RuleForm({ item, nextOrder, onClose, onDelete }: { item: SpRuleItem | null; nextOrder: number; onClose: () => void; onDelete?: () => void }) {
  const actions = useSpiritualActions()
  const [title, setTitle] = useState(item?.title ?? '')
  const [kind, setKind] = useState<RuleKind>(item?.kind ?? 'prayer')
  const [frequency, setFrequency] = useState<RuleFrequency>(item?.frequency ?? 'daily')
  const [days, setDays] = useState<number[]>(item?.weekdays ?? [])
  const [time, setTime] = useState(item?.time_of_day?.slice(0, 5) ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [active, setActive] = useState(item?.active ?? true)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Dê um nome à prática.')
    if (frequency === 'weekdays' && days.length === 0) return setError('Escolha ao menos um dia da semana.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveRuleItem(item?.id ?? null, {
      title: title.trim(), kind, frequency, weekdays: frequency === 'weekdays' ? [...days].sort((a, b) => a - b) : [],
      time_of_day: time || null, notes: notes.trim(), active, ...(item ? {} : { sort_order: nextOrder }),
    })
    setBusy(false)
    if (saved) { actions.toast('Prática salva.'); onClose() }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Prática"><Input autoFocus maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Angelus ao meio-dia" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo"><Select value={kind} onChange={(e) => setKind(e.target.value as RuleKind)}>{(Object.keys(KIND_LABEL) as RuleKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</Select></Field>
        <Field label="Frequência"><Select value={frequency} onChange={(e) => setFrequency(e.target.value as RuleFrequency)}>{(Object.keys(FREQUENCY_LABEL) as RuleFrequency[]).map((f) => <option key={f} value={f}>{FREQUENCY_LABEL[f]}</option>)}</Select></Field>
      </div>
      {frequency === 'weekdays' && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-text">Dias da semana</legend>
          <div className="flex flex-wrap gap-2">
            {DAY_NAME.map((name, d) => (
              <button key={name} type="button" aria-pressed={days.includes(d)} onClick={() => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))} className={cn('rounded-full border px-3 py-1 text-sm transition-colors', days.includes(d) ? 'border-primary/50 bg-primary/15 text-text' : 'border-border text-muted hover:text-text')}>{name}</button>
            ))}
          </div>
        </fieldset>
      )}
      <Field label="Horário (opcional)"><Input type="time" className="max-w-40" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
      <Field label="Observações (opcional)"><Textarea rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <label className="flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-[var(--primary)]" />Prática ativa</label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
        {onDelete ? <Button variant="ghost" className="text-danger" onClick={onDelete}>Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}
