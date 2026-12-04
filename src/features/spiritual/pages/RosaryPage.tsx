import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Cross, Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { formatFullDate, isISODate, weekday } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { findSystemPrayer } from '../content/prayers'
import {
  MYSTERY_SETS,
  SCHEME_LABEL,
  buildRosarySequence,
  mysterySetForWeekday,
  setsForScheme,
  weekdaysLabel,
  type MysterySet,
  type RosaryScheme,
} from '../content/rosary'
import { ConfirmDialog, SpEmpty } from '../components/common'
import { useRosaryLogs, useRosaryScheme, useSpiritualActions } from '../hooks/useSpiritual'
import type { SpRosaryLog } from '../types'

export function RosaryPage() {
  usePageTitle('Santo Rosário')
  const { today } = useToday()
  const scheme = useRosaryScheme()
  const actions = useSpiritualActions()
  const logsQuery = useRosaryLogs()
  const [tab, setTab] = useState<'pray' | 'history'>('pray')
  const suggested = mysterySetForWeekday(weekday(today), scheme)
  const [chosen, setChosen] = useState<MysterySet | null>(null)
  const set = chosen && setsForScheme(scheme).includes(chosen) ? chosen : suggested
  const info = MYSTERY_SETS[set]

  return (
    <div className="space-y-6">
      <PageHeader title="Santo Rosário" description="Meditar a vida de Cristo com Maria, sem pressa e sem contagem de resultados.">
        <Segmented
          label="Seção"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'pray', label: 'Rezar' },
            { value: 'history', label: 'Histórico' },
          ]}
        />
      </PageHeader>

      {tab === 'pray' ? (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-medium text-text">Esquema de mistérios</h2>
                <p className="text-sm text-muted">Define quais mistérios são indicados em cada dia da semana.</p>
              </div>
              <Segmented
                label="Esquema de mistérios"
                value={scheme}
                onChange={(value: RosaryScheme) => void actions.saveScheme(value)}
                options={[
                  { value: 'traditional', label: 'Tradicional' },
                  { value: 'with_luminous', label: 'Com Luminosos' },
                ]}
              />
            </div>
            <p className="mt-3 text-xs text-muted">{SCHEME_LABEL[scheme]}. {scheme === 'traditional' ? 'Quinze mistérios, como no Rosário anterior a 2002.' : 'Inclui os Mistérios Luminosos propostos por São João Paulo II em 2002.'}</p>
          </Card>

          <section aria-label="Escolha dos mistérios" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {setsForScheme(scheme).map((key) => {
              const item = MYSTERY_SETS[key]
              const active = key === set
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setChosen(key)}
                  className={cn(
                    'card-surface card-interactive rounded-xl border bg-surface p-4 text-left',
                    active ? 'border-primary/60 ring-1 ring-primary/30' : 'border-border',
                  )}
                >
                  <span className="font-serif text-lg font-medium text-text">{item.name}</span>
                  <span className="mt-1 block text-xs text-muted">{weekdaysLabel(key, scheme)}</span>
                  {key === suggested && <span className="mt-2 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-xs text-gold">Indicado para hoje</span>}
                </button>
              )
            })}
          </section>

          {info.note && <Alert kind="success">{info.note}</Alert>}

          <MysteriesList set={set} />
          <Recitation key={set} set={set} today={today} />
        </>
      ) : (
        <History loading={logsQuery.isPending} failed={logsQuery.isError} logs={logsQuery.data ?? []} today={today} onNew={() => setTab('pray')} />
      )}
    </div>
  )
}

function MysteriesList({ set }: { set: MysterySet }) {
  const info = MYSTERY_SETS[set]
  return (
    <Card>
      <h2 className="font-serif text-xl font-medium text-text">{info.name}</h2>
      <p className="mb-4 mt-1 text-xs text-muted">Os frutos seguem uma lista tradicional e variam conforme o autor; use-os como sugestão para a meditação.</p>
      <ol className="space-y-4">
        {info.mysteries.map((m, i) => (
          <li key={m.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold/40 font-serif text-sm text-gold" aria-hidden="true">{i + 1}</span>
            <div>
              <p className="font-medium text-text">{m.title} <span className="text-xs font-normal text-muted">· {m.reference}</span></p>
              <p className="mt-0.5 text-sm text-muted">{m.meditation}</p>
              <p className="mt-1 text-xs text-gold">Fruto: {m.fruit}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/** Acompanhamento da recitação: passo a passo, com contador de Ave-Marias. */
function Recitation({ set, today }: { set: MysterySet; today: string }) {
  const steps = useMemo(() => buildRosarySequence(set), [set])
  const [index, setIndex] = useState<number | null>(null)
  const [beads, setBeads] = useState(0)
  const [saveOpen, setSaveOpen] = useState(false)

  if (index === null) {
    return (
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-medium text-text">Acompanhar a recitação</h2>
          <p className="text-sm text-muted">Um passo de cada vez: Credo, dezenas, Ave-Marias e a Salve Rainha.</p>
        </div>
        <Button onClick={() => { setIndex(0); setBeads(0) }}>Começar</Button>
      </Card>
    )
  }

  const step = steps[index]!
  const prayer = step.prayerSlug ? findSystemPrayer(step.prayerSlug) : undefined
  const progress = Math.round((index / steps.length) * 100)

  function next() {
    if (step.count > 1 && beads + 1 < step.count) return setBeads(beads + 1)
    setBeads(0)
    if (index! + 1 >= steps.length) return setSaveOpen(true)
    setIndex(index! + 1)
  }
  function back() {
    if (beads > 0) return setBeads(beads - 1)
    if (index! > 0) {
      const prev = steps[index! - 1]!
      setIndex(index! - 1)
      setBeads(prev.count > 1 ? prev.count - 1 : 0)
    }
  }

  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.16em] text-gold">{step.decade > 0 ? `${step.decade}ª dezena` : step.kind === 'closing' ? 'Conclusão' : 'Início'}</p>
        <Button variant="ghost" onClick={() => { setIndex(null); setBeads(0) }}>Encerrar</Button>
      </div>
      <div role="progressbar" aria-label="Andamento do Rosário" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1 overflow-hidden rounded-full bg-surface-muted">
        <div className="h-full bg-gradient-to-r from-primary to-blue transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>

      {step.kind === 'announce' && step.mystery ? (
        <div>
          <h2 className="font-serif text-2xl text-text">{step.label}: {step.mystery.title}</h2>
          <p className="mt-1 text-xs text-muted">{step.mystery.reference}</p>
          <p className="mt-3 text-muted">{step.mystery.meditation}</p>
          <p className="mt-2 text-sm text-gold">Fruto: {step.mystery.fruit}</p>
        </div>
      ) : (
        <div>
          <h2 className="font-serif text-2xl text-text">{step.label}</h2>
          {prayer && <p lang="pt-BR" className="mt-3 whitespace-pre-line font-serif text-[1.1rem] leading-relaxed text-text">{prayer.body}</p>}
        </div>
      )}

      {step.count > 1 && (
        <div aria-live="polite" className="flex flex-wrap items-center gap-2">
          {Array.from({ length: step.count }, (_, i) => (
            <span key={i} aria-hidden="true" className={cn('size-3.5 rounded-full border transition-colors', i <= beads ? 'border-gold bg-gold' : 'border-border bg-surface-muted')} />
          ))}
          <span className="ml-2 text-sm tabular-nums text-muted">{beads + 1} de {step.count}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button variant="secondary" onClick={back} disabled={index === 0 && beads === 0}><ChevronLeft className="size-4" aria-hidden="true" />Anterior</Button>
        <Button onClick={next}>{index === steps.length - 1 ? 'Concluir' : 'Próximo'}<ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>

      <Dialog open={saveOpen} onClose={() => setSaveOpen(false)} title="Rosário concluído" description="Deseja guardar este Rosário no seu histórico pessoal?">
        <RosaryLogForm
          log={null}
          initial={{ set, date: today }}
          onClose={() => setSaveOpen(false)}
          onSaved={() => { setSaveOpen(false); setIndex(null); setBeads(0) }}
          skipLabel="Agora não"
          onSkip={() => { setSaveOpen(false); setIndex(null); setBeads(0) }}
        />
      </Dialog>
    </Card>
  )
}

type LogFormProps = {
  log: SpRosaryLog | null
  initial?: { set: MysterySet; date: string }
  onClose: () => void
  onSaved?: () => void
  skipLabel?: string
  onSkip?: () => void
}

function RosaryLogForm({ log, initial, onClose, onSaved, skipLabel, onSkip }: LogFormProps) {
  const actions = useSpiritualActions()
  const [date, setDate] = useState(log?.prayed_on ?? initial?.date ?? '')
  const [set, setSet] = useState<MysterySet>(log?.mystery_set ?? initial?.set ?? 'joyful')
  const [intention, setIntention] = useState(log?.intention ?? '')
  const [note, setNote] = useState(log?.note ?? '')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isISODate(date)) return setError('Informe uma data válida.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveRosary(log?.id ?? null, { prayed_on: date, mystery_set: set, intention: intention.trim(), note })
    setBusy(false)
    if (saved) {
      actions.toast('Registro salvo.')
      onSaved?.()
      onClose()
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Mistérios">
          <Select value={set} onChange={(e) => setSet(e.target.value as MysterySet)}>
            {(Object.keys(MYSTERY_SETS) as MysterySet[]).map((k) => <option key={k} value={k}>{MYSTERY_SETS[k].name}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Intenção (opcional)"><Input maxLength={300} value={intention} onChange={(e) => setIntention(e.target.value)} /></Field>
      <Field label="Observações (opcional)"><Textarea rows={4} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que ficou no coração durante a meditação…" /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onSkip ?? onClose} disabled={busy}>{skipLabel ?? 'Cancelar'}</Button>
        <Button type="submit" loading={busy}>Salvar</Button>
      </div>
    </form>
  )
}

function History({ logs, loading, failed, today, onNew }: { logs: SpRosaryLog[]; loading: boolean; failed: boolean; today: string; onNew: () => void }) {
  const actions = useSpiritualActions()
  const [edit, setEdit] = useState<{ open: boolean; log: SpRosaryLog | null }>({ open: false, log: null })
  const [confirm, setConfirm] = useState<SpRosaryLog | null>(null)

  if (failed) return <Alert>Não foi possível carregar o histórico. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
  if (loading) return null
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button variant="secondary" onClick={() => setEdit({ open: true, log: { id: '', user_id: '', prayed_on: today, mystery_set: 'joyful', intention: '', note: '', created_at: '', updated_at: '' } })}>Registrar um Rosário rezado</Button></div>
      {logs.length === 0 ? (
        <SpEmpty icon={Cross} title="Nenhum Rosário registrado" text="Quando quiser, registre um Rosário para guardar a data, a intenção e o que meditou.">
          <Button onClick={onNew}>Ir para a recitação</Button>
        </SpEmpty>
      ) : (
        <ul className="space-y-3">
          {logs.map((log) => (
            <li key={log.id}>
              <Card className="p-4 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-lg text-text">{MYSTERY_SETS[log.mystery_set].name}</p>
                    <p className="text-xs capitalize text-muted">{formatFullDate(log.prayed_on)}</p>
                    {log.intention && <p className="mt-2 text-sm text-text">Intenção: {log.intention}</p>}
                    {log.note && <p className="mt-1 whitespace-pre-line text-sm text-muted">{log.note}</p>}
                  </div>
                  <div className="flex shrink-0">
                    <IconButton label="Editar registro" onClick={() => setEdit({ open: true, log })}><Pencil className="size-4" aria-hidden="true" /></IconButton>
                    <IconButton label="Excluir registro" onClick={() => setConfirm(log)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={edit.open} onClose={() => setEdit({ open: false, log: null })} title={edit.log?.id ? 'Editar registro' : 'Registrar Rosário'}>
        <RosaryLogForm log={edit.log?.id ? edit.log : null} initial={{ set: 'joyful', date: today }} onClose={() => setEdit({ open: false, log: null })} />
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir registro?" message="O registro deste Rosário será removido do seu histórico." onConfirm={() => (confirm ? actions.deleteRosary(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </div>
  )
}
