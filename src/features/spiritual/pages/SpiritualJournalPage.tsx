import { useMemo, useState } from 'react'
import { NotebookPen, Plus, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { TagInput } from '@/features/tasks/components/TagInput'
import { formatFullDate, formatMonthYear, isISODate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { Chips, ConfirmDialog, PrivacyNote, SpEmpty, normalize } from '../components/common'
import { useSpiritualActions, useSpiritualJournal } from '../hooks/useSpiritual'
import type { SpJournalEntry } from '../types'

const excerpt = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 260)

export function SpiritualJournalPage() {
  usePageTitle('Diário espiritual')
  const query = useSpiritualJournal()
  const actions = useSpiritualActions()
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('all')
  const [dialog, setDialog] = useState<{ open: boolean; entry: SpJournalEntry | null }>({ open: false, entry: null })
  const [confirm, setConfirm] = useState<SpJournalEntry | null>(null)

  const entries = useMemo(() => query.data ?? [], [query.data])
  const tags = useMemo(() => Array.from(new Set(entries.flatMap((e) => e.tags))).sort((a, b) => a.localeCompare(b, 'pt-BR')), [entries])
  const filtered = useMemo(() => {
    const q = normalize(search.trim())
    return entries.filter((e) => (tag === 'all' || e.tags.includes(tag)) && (!q || normalize(`${e.title} ${e.body} ${e.resolution} ${e.tags.join(' ')}`).includes(q)))
  }, [entries, search, tag])
  const groups = useMemo(() => {
    const map = new Map<string, SpJournalEntry[]>()
    for (const e of filtered) map.set(e.entry_date.slice(0, 7), [...(map.get(e.entry_date.slice(0, 7)) ?? []), e])
    return [...map.entries()]
  }, [filtered])

  return (
    <div className="space-y-6">
      <PageHeader title="Diário espiritual" description="Um espaço de silêncio para reflexões e propósitos, separado do seu Diário geral.">
        <Button onClick={() => setDialog({ open: true, entry: null })}><Plus className="size-4" aria-hidden="true" />Nova reflexão</Button>
      </PageHeader>
      <PrivacyNote>Somente você acessa este diário. Ele não se mistura com o Diário geral do Ordinis e não é usado em estatísticas.</PrivacyNote>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input type="search" aria-label="Pesquisar no diário espiritual" placeholder="Pesquisar" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {tags.length > 0 && <Chips label="Filtrar por etiqueta" value={tag} onChange={setTag} options={[{ value: 'all', label: 'Todas' }, ...tags.map((t) => ({ value: t, label: `#${t}` }))]} />}

      {query.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando…" /></div>
      ) : query.isError ? (
        <Alert>Não foi possível carregar o diário espiritual. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
      ) : entries.length === 0 ? (
        <SpEmpty icon={NotebookPen} title="Um caderno em branco" text="Escreva uma reflexão, um propósito, uma graça recebida. Só você lerá."><Button onClick={() => setDialog({ open: true, entry: null })}>Escrever a primeira reflexão</Button></SpEmpty>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma entrada corresponde à busca.</p>
      ) : (
        <div className="space-y-8">
          {groups.map(([month, list]) => (
            <section key={month} aria-label={formatMonthYear(`${month}-01`)}>
              <h2 className="mb-3 font-serif text-xl capitalize text-gold">{formatMonthYear(`${month}-01`)}</h2>
              <ul className="space-y-3">
                {list.map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setDialog({ open: true, entry: e })} className="card-surface card-interactive block w-full rounded-xl border border-border bg-surface p-5 text-left">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-serif text-xl text-text">{e.title || 'Sem título'}</span>
                        <span className="shrink-0 text-xs capitalize text-muted">{formatFullDate(e.entry_date)}</span>
                      </span>
                      {e.body && <span className="mt-2 block font-serif text-[1.02rem] leading-relaxed text-muted">{excerpt(e.body)}</span>}
                      {e.resolution && <span className="mt-3 block border-l-2 border-gold/60 pl-3 text-sm text-text"><span className="text-xs uppercase tracking-[0.14em] text-gold">Propósito</span><br />{e.resolution}</span>}
                      {e.tags.length > 0 && <span className="mt-3 flex flex-wrap gap-x-3 text-xs text-muted">{e.tags.map((t) => <span key={t}>#{t}</span>)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, entry: null })} title={dialog.entry ? 'Editar reflexão' : 'Nova reflexão'} size="lg">
        <EntryForm
          entry={dialog.entry}
          suggestions={tags}
          onClose={() => setDialog({ open: false, entry: null })}
          onDelete={dialog.entry ? () => { const x = dialog.entry; setDialog({ open: false, entry: null }); setConfirm(x) } : undefined}
        />
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir reflexão?" message="A entrada será removida definitivamente." onConfirm={() => (confirm ? actions.deleteJournal(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </div>
  )
}

function EntryForm({ entry, suggestions, onClose, onDelete }: { entry: SpJournalEntry | null; suggestions: string[]; onClose: () => void; onDelete?: () => void }) {
  const { today } = useToday()
  const actions = useSpiritualActions()
  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry?.entry_date ?? today)
  const [body, setBody] = useState(entry?.body ?? '')
  const [resolution, setResolution] = useState(entry?.resolution ?? '')
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [])
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isISODate(date)) return setError('Informe uma data válida.')
    if (!title.trim() && !body.trim() && !resolution.trim()) return setError('Escreva um título, uma reflexão ou um propósito.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveJournal(entry?.id ?? null, { title: title.trim(), body, resolution: resolution.trim(), entry_date: date, tags })
    setBusy(false)
    if (saved) { actions.toast('Reflexão salva.'); onClose() }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field label="Título"><Input autoFocus maxLength={200} placeholder="Opcional" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Reflexão"><Textarea rows={11} maxLength={100000} placeholder="Escreva com calma, diante de Deus…" className="font-serif text-[1.02rem] leading-relaxed" value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      <Field label="Propósito (opcional)" hint="Uma resolução concreta e possível."><Textarea rows={2} maxLength={2000} value={resolution} onChange={(e) => setResolution(e.target.value)} /></Field>
      <div>
        <label htmlFor="sp-journal-tags" className="mb-1.5 block text-sm font-medium text-text">Etiquetas</label>
        <TagInput id="sp-journal-tags" value={tags} onChange={setTags} suggestions={suggestions} />
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
        {onDelete ? <Button variant="ghost" className="text-danger" onClick={onDelete}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}
