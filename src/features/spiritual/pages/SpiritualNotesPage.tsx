import { useMemo, useState } from 'react'
import { Pin, PinOff, Plus, Search, StickyNote, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { TagInput } from '@/features/tasks/components/TagInput'
import { usePageTitle } from '@/lib/usePageTitle'
import { Chips, ConfirmDialog, SpEmpty, normalize } from '../components/common'
import { useSpiritualActions, useSpiritualNotes } from '../hooks/useSpiritual'
import type { NoteKind, SpNote } from '../types'

const KIND_LABEL: Record<NoteKind, string> = { thought: 'Pensamento', reference: 'Referência', quote: 'Citação', study: 'Estudo', other: 'Outro' }
type Filter = 'all' | NoteKind

export function SpiritualNotesPage() {
  usePageTitle('Anotações espirituais')
  const query = useSpiritualNotes()
  const actions = useSpiritualActions()
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<Filter>('all')
  const [dialog, setDialog] = useState<{ open: boolean; note: SpNote | null }>({ open: false, note: null })
  const [confirm, setConfirm] = useState<SpNote | null>(null)

  const notes = useMemo(() => query.data ?? [], [query.data])
  const tags = useMemo(() => Array.from(new Set(notes.flatMap((n) => n.tags))).sort((a, b) => a.localeCompare(b, 'pt-BR')), [notes])
  const filtered = useMemo(() => {
    const q = normalize(search.trim())
    return notes.filter((n) => (kind === 'all' || n.kind === kind) && (!q || normalize(`${n.title} ${n.body} ${n.source_ref} ${n.tags.join(' ')}`).includes(q)))
  }, [notes, search, kind])

  return (
    <div className="space-y-6">
      <PageHeader title="Anotações espirituais" description="Pensamentos, citações, referências e estudos, em um só lugar.">
        <Button onClick={() => setDialog({ open: true, note: null })}><Plus className="size-4" aria-hidden="true" />Nova anotação</Button>
      </PageHeader>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input type="search" aria-label="Pesquisar anotações" placeholder="Pesquisar" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Chips<Filter> label="Filtrar por tipo" value={kind} onChange={setKind} options={[{ value: 'all', label: 'Todas' }, ...(Object.keys(KIND_LABEL) as NoteKind[]).map((k) => ({ value: k as Filter, label: KIND_LABEL[k] }))]} />

      {query.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando…" /></div>
      ) : query.isError ? (
        <Alert>Não foi possível carregar as anotações. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
      ) : notes.length === 0 ? (
        <SpEmpty icon={StickyNote} title="Sem anotações ainda" text="Guarde uma frase de um santo, uma referência bíblica, um ponto de estudo."><Button onClick={() => setDialog({ open: true, note: null })}>Criar anotação</Button></SpEmpty>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma anotação corresponde à busca.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {filtered.map((n) => (
            <li key={n.id} className="relative">
              <button type="button" onClick={() => setDialog({ open: true, note: n })} className="card-surface card-interactive block h-full w-full rounded-xl border border-border bg-surface p-4 pr-12 text-left">
                <span className="text-xs uppercase tracking-[0.14em] text-gold">{KIND_LABEL[n.kind]}</span>
                <span className="mt-1 block font-serif text-lg text-text">{n.title || 'Sem título'}</span>
                {n.body && <span className="mt-1 line-clamp-4 block whitespace-pre-line text-sm text-muted">{n.body}</span>}
                {n.source_ref && <span className="mt-2 block text-xs text-muted">{n.source_ref}</span>}
                {n.tags.length > 0 && <span className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted">{n.tags.map((t) => <span key={t}>#{t}</span>)}</span>}
              </button>
              <IconButton
                label={n.pinned ? `Desafixar ${n.title || 'anotação'}` : `Fixar ${n.title || 'anotação'}`}
                aria-pressed={n.pinned}
                className="absolute right-2 top-2"
                onClick={() => void actions.saveNote(n.id, { title: n.title, body: n.body, kind: n.kind, source_ref: n.source_ref, tags: n.tags, pinned: !n.pinned })}
              >
                {n.pinned ? <Pin className="size-4 fill-gold text-gold" aria-hidden="true" /> : <PinOff className="size-4" aria-hidden="true" />}
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, note: null })} title={dialog.note ? 'Editar anotação' : 'Nova anotação'} size="lg">
        <NoteForm
          note={dialog.note}
          suggestions={tags}
          onClose={() => setDialog({ open: false, note: null })}
          onDelete={dialog.note ? () => { const x = dialog.note; setDialog({ open: false, note: null }); setConfirm(x) } : undefined}
        />
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir anotação?" message="A anotação será removida definitivamente." onConfirm={() => (confirm ? actions.deleteNote(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </div>
  )
}

function NoteForm({ note, suggestions, onClose, onDelete }: { note: SpNote | null; suggestions: string[]; onClose: () => void; onDelete?: () => void }) {
  const actions = useSpiritualActions()
  const [title, setTitle] = useState(note?.title ?? '')
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? 'thought')
  const [body, setBody] = useState(note?.body ?? '')
  const [source, setSource] = useState(note?.source_ref ?? '')
  const [tags, setTags] = useState<string[]>(note?.tags ?? [])
  const [pinned, setPinned] = useState(note?.pinned ?? false)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() && !body.trim()) return setError('Escreva um título ou um texto.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveNote(note?.id ?? null, { title: title.trim(), body, kind, source_ref: source.trim(), tags, pinned })
    setBusy(false)
    if (saved) { actions.toast('Anotação salva.'); onClose() }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <Field label="Título"><Input autoFocus maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Tipo"><Select value={kind} onChange={(e) => setKind(e.target.value as NoteKind)}>{(Object.keys(KIND_LABEL) as NoteKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</Select></Field>
      </div>
      <Field label="Texto"><Textarea rows={9} maxLength={100000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      <Field label="Fonte ou referência (opcional)" hint="Ex.: livro e página, versículo, documento."><Input maxLength={300} value={source} onChange={(e) => setSource(e.target.value)} /></Field>
      <div>
        <label htmlFor="sp-note-tags" className="mb-1.5 block text-sm font-medium text-text">Etiquetas</label>
        <TagInput id="sp-note-tags" value={tags} onChange={setTags} suggestions={suggestions} />
      </div>
      <label className="flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="size-4 accent-[var(--primary)]" />Fixar no topo</label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
        {onDelete ? <Button variant="ghost" className="text-danger" onClick={onDelete}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}
