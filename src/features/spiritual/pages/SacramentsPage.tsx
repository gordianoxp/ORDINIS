import { useState } from 'react'
import { Plus, Sunrise, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { formatFullDate, isISODate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { Chips, ConfirmDialog, PrivacyNote, SpEmpty } from '../components/common'
import { useSacraments, useSpiritualActions } from '../hooks/useSpiritual'
import type { SacramentKind, SpSacramentRecord } from '../types'

const KIND_LABEL: Record<SacramentKind, string> = {
  confession: 'Confissão',
  mass: 'Santa Missa',
  communion: 'Sagrada Comunhão',
  baptism: 'Batismo',
  confirmation: 'Crisma',
  marriage: 'Matrimônio',
  holy_orders: 'Ordem',
  anointing: 'Unção dos Enfermos',
  other: 'Outra observação',
}

type Filter = 'all' | SacramentKind

export function SacramentsPage() {
  usePageTitle('Registros sacramentais')
  const query = useSacraments()
  const actions = useSpiritualActions()
  const [filter, setFilter] = useState<Filter>('all')
  const [dialog, setDialog] = useState<{ open: boolean; record: SpSacramentRecord | null }>({ open: false, record: null })
  const [confirm, setConfirm] = useState<SpSacramentRecord | null>(null)

  const records = (query.data ?? []).filter((r) => filter === 'all' || r.kind === filter)
  const kinds = Array.from(new Set((query.data ?? []).map((r) => r.kind)))

  return (
    <div className="space-y-6">
      <PageHeader title="Registros sacramentais" description="Anotações pessoais, opcionais, sobre a sua vida sacramental.">
        <Button onClick={() => setDialog({ open: true, record: null })}><Plus className="size-4" aria-hidden="true" />Novo registro</Button>
      </PageHeader>
      <PrivacyNote>
        Estes registros são só seus, protegidos e opcionais. Os sacramentos não são tarefas nem metas: aqui não há pontuação, contagem ou lembretes de cobrança. Por prudência, não escreva o conteúdo da confissão; guarde apenas o que ajuda a sua memória e gratidão.
      </PrivacyNote>

      {kinds.length > 1 && <Chips<Filter> label="Filtrar por tipo" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'Todos' }, ...kinds.map((k) => ({ value: k as Filter, label: KIND_LABEL[k] }))]} />}

      {query.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando…" /></div>
      ) : query.isError ? (
        <Alert>Não foi possível carregar os registros. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
      ) : records.length === 0 ? (
        <SpEmpty icon={Sunrise} title="Nenhum registro" text="Quando quiser, registre uma data, um lugar ou uma observação de gratidão.">
          <Button onClick={() => setDialog({ open: true, record: null })}>Fazer um registro</Button>
        </SpEmpty>
      ) : (
        <ul className="space-y-3">
          {records.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => setDialog({ open: true, record: r })} className="card-surface card-interactive block w-full rounded-xl border border-border bg-surface p-4 text-left">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-lg text-text">{KIND_LABEL[r.kind]}</span>
                  <span className="shrink-0 text-xs capitalize text-muted">{formatFullDate(r.occurred_on)}</span>
                </span>
                {r.place && <span className="block text-sm text-muted">{r.place}</span>}
                {r.note && <span className="mt-1 line-clamp-2 block whitespace-pre-line text-sm text-muted">{r.note}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, record: null })} title={dialog.record ? 'Editar registro' : 'Novo registro'} size="lg">
        <RecordForm
          record={dialog.record}
          onClose={() => setDialog({ open: false, record: null })}
          onDelete={dialog.record ? () => { const r = dialog.record; setDialog({ open: false, record: null }); setConfirm(r) } : undefined}
        />
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir registro?" message="O registro será removido definitivamente." onConfirm={() => (confirm ? actions.deleteSacrament(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </div>
  )
}

function RecordForm({ record, onClose, onDelete }: { record: SpSacramentRecord | null; onClose: () => void; onDelete?: () => void }) {
  const { today } = useToday()
  const actions = useSpiritualActions()
  const [kind, setKind] = useState<SacramentKind>(record?.kind ?? 'mass')
  const [date, setDate] = useState(record?.occurred_on ?? today)
  const [place, setPlace] = useState(record?.place ?? '')
  const [note, setNote] = useState(record?.note ?? '')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isISODate(date)) return setError('Informe uma data válida.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveSacrament(record?.id ?? null, { kind, occurred_on: date, place: place.trim(), note })
    setBusy(false)
    if (saved) { actions.toast('Registro salvo.'); onClose() }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo"><Select value={kind} onChange={(e) => setKind(e.target.value as SacramentKind)}>{(Object.keys(KIND_LABEL) as SacramentKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</Select></Field>
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Lugar (opcional)"><Input maxLength={160} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Paróquia, capela…" /></Field>
      <Field label="Observações (opcional)"><Textarea rows={5} maxLength={10000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
        {onDelete ? <Button variant="ghost" className="text-danger" onClick={onDelete}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}
