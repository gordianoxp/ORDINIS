import { useMemo, useState } from 'react'
import { Library, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { formatFullDate, formatNumericDate, isISODate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { Chips, ConfirmDialog, ProgressBar, SpEmpty } from '../components/common'
import { useBookNotes, useBooks, useReadingLogs, useSpiritualActions } from '../hooks/useSpiritual'
import { STATUS_LABEL, pagesPerDayNeeded, progressPercent } from '../lib/reading'
import type { BookStatus, SpBook } from '../types'

type Filter = 'all' | BookStatus
const toInt = (value: string): number | null => {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function ReadingsPage() {
  usePageTitle('Leituras espirituais')
  const { today } = useToday()
  const books = useBooks()
  const [filter, setFilter] = useState<Filter>('all')
  const [bookDialog, setBookDialog] = useState<{ open: boolean; book: SpBook | null }>({ open: false, book: null })
  const [detailId, setDetailId] = useState<string | null>(null)

  const list = useMemo(() => {
    const all = books.data ?? []
    const order: Record<BookStatus, number> = { reading: 0, paused: 1, want: 2, done: 3 }
    return all.filter((b) => filter === 'all' || b.status === filter).sort((a, b) => order[a.status] - order[b.status])
  }, [books.data, filter])
  const detail = (books.data ?? []).find((b) => b.id === detailId) ?? null

  return (
    <div className="space-y-6">
      <PageHeader title="Leituras espirituais" description="Acompanhe vários livros ao mesmo tempo, no seu ritmo.">
        <Button onClick={() => setBookDialog({ open: true, book: null })}><Plus className="size-4" aria-hidden="true" />Novo livro</Button>
      </PageHeader>

      <Chips<Filter>
        label="Filtrar por situação"
        value={filter}
        onChange={setFilter}
        options={[{ value: 'all', label: 'Todos' }, { value: 'reading', label: 'Lendo' }, { value: 'want', label: 'Quero ler' }, { value: 'paused', label: 'Pausados' }, { value: 'done', label: 'Concluídos' }]}
      />

      {books.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando livros…" /></div>
      ) : books.isError ? (
        <Alert>Não foi possível carregar as leituras. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
      ) : list.length === 0 ? (
        <SpEmpty icon={Library} title={filter === 'all' ? 'Sua estante está vazia' : 'Nenhum livro nesta situação'} text="Cadastre um livro que está lendo ou que pretende ler.">
          <Button onClick={() => setBookDialog({ open: true, book: null })}>Cadastrar livro</Button>
        </SpEmpty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((book) => {
            const percent = progressPercent(book)
            const perDay = pagesPerDayNeeded(book, today)
            return (
              <li key={book.id}>
                <button type="button" onClick={() => setDetailId(book.id)} className="card-surface card-interactive block h-full w-full rounded-xl border border-border bg-surface p-4 text-left">
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-serif text-lg font-medium leading-snug text-text">{book.title}</span>
                      <span className="block text-sm text-muted">{[book.author, book.category].filter(Boolean).join(' · ') || 'Sem autor informado'}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">{STATUS_LABEL[book.status]}</span>
                  </span>
                  {percent !== null ? (
                    <span className="mt-3 block space-y-1.5">
                      <ProgressBar percent={percent} label={`Progresso em ${book.title}`} />
                      <span className="flex justify-between text-xs text-muted tabular-nums"><span>{book.current_page} de {book.total_pages} páginas</span><span>{percent}%</span></span>
                    </span>
                  ) : (
                    <span className="mt-3 block text-xs text-muted">{book.current_page > 0 ? `Na página ${book.current_page}` : 'Sem total de páginas informado'}</span>
                  )}
                  {book.status !== 'done' && book.goal_date && <span className="mt-2 block text-xs text-gold">Meta: até {formatNumericDate(book.goal_date)}{perDay ? ` · cerca de ${perDay} pág./dia` : ''}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={bookDialog.open} onClose={() => setBookDialog({ open: false, book: null })} title={bookDialog.book ? 'Editar livro' : 'Novo livro'} size="lg">
        <BookForm book={bookDialog.book} today={today} onClose={() => setBookDialog({ open: false, book: null })} />
      </Dialog>

      <Dialog open={detail !== null} onClose={() => setDetailId(null)} title={detail?.title ?? 'Livro'} description={detail?.author || undefined} size="lg">
        {detail && <BookDetail book={detail} today={today} onEdit={() => { setDetailId(null); setBookDialog({ open: true, book: detail }) }} onDeleted={() => setDetailId(null)} />}
      </Dialog>
    </div>
  )
}

function BookForm({ book, today, onClose }: { book: SpBook | null; today: string; onClose: () => void }) {
  const actions = useSpiritualActions()
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [category, setCategory] = useState(book?.category ?? '')
  const [status, setStatus] = useState<BookStatus>(book?.status ?? 'reading')
  const [total, setTotal] = useState(book?.total_pages?.toString() ?? '')
  const [current, setCurrent] = useState(book?.current_page?.toString() ?? '0')
  const [goalDate, setGoalDate] = useState(book?.goal_date ?? '')
  const [goalPerDay, setGoalPerDay] = useState(book?.goal_per_day?.toString() ?? '')
  const [notes, setNotes] = useState(book?.notes ?? '')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Informe o título do livro.')
    const totalPages = total.trim() ? toInt(total) : null
    if (total.trim() && (totalPages === null || totalPages < 1)) return setError('O total de páginas deve ser um número maior que zero.')
    const currentPage = toInt(current || '0')
    if (currentPage === null) return setError('A página atual deve ser um número válido.')
    if (totalPages !== null && currentPage > totalPages) return setError('A página atual não pode passar do total.')
    if (goalDate && !isISODate(goalDate)) return setError('Informe uma data de meta válida.')
    const perDay = goalPerDay.trim() ? toInt(goalPerDay) : null
    if (goalPerDay.trim() && (perDay === null || perDay < 1)) return setError('A meta diária deve ser um número maior que zero.')
    setError(undefined)
    setBusy(true)
    const startedOn = book?.started_on ?? (status === 'reading' || status === 'done' ? today : null)
    const finishedOn = status === 'done' ? (book?.finished_on ?? today) : null
    const saved = await actions.saveBook(book, {
      title: title.trim(), author: author.trim(), category: category.trim(), status,
      total_pages: totalPages, current_page: status === 'done' && totalPages ? totalPages : currentPage,
      goal_date: goalDate || null, goal_per_day: perDay, started_on: startedOn, finished_on: finishedOn, notes,
    })
    setBusy(false)
    if (saved) { actions.toast('Livro salvo.'); onClose() }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Título"><Input autoFocus maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Autor"><Input maxLength={160} value={author} onChange={(e) => setAuthor(e.target.value)} /></Field>
        <Field label="Categoria" hint="Ex.: Vida dos santos, Doutrina, Oração."><Input maxLength={60} value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Situação">
          <Select value={status} onChange={(e) => setStatus(e.target.value as BookStatus)}>
            {(Object.keys(STATUS_LABEL) as BookStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
        </Field>
        <Field label="Total de páginas"><Input inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} /></Field>
        <Field label="Página atual"><Input inputMode="numeric" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Meta: terminar até (opcional)"><Input type="date" value={goalDate} onChange={(e) => setGoalDate(e.target.value)} /></Field>
        <Field label="Meta: páginas por dia (opcional)"><Input inputMode="numeric" value={goalPerDay} onChange={(e) => setGoalPerDay(e.target.value)} /></Field>
      </div>
      <Field label="Observações (opcional)"><Textarea rows={3} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button>
        <Button type="submit" loading={busy}>Salvar</Button>
      </div>
    </form>
  )
}

function BookDetail({ book, today, onEdit, onDeleted }: { book: SpBook; today: string; onEdit: () => void; onDeleted: () => void }) {
  const actions = useSpiritualActions()
  const logs = (useReadingLogs().data ?? []).filter((l) => l.book_id === book.id)
  const notes = (useBookNotes().data ?? []).filter((n) => n.book_id === book.id)
  const [date, setDate] = useState(today)
  const [pageTo, setPageTo] = useState('')
  const [pages, setPages] = useState('')
  const [chapter, setChapter] = useState('')
  const [logNote, setLogNote] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [notePage, setNotePage] = useState('')
  const [error, setError] = useState<string>()
  const [confirm, setConfirm] = useState(false)
  const percent = progressPercent(book)

  async function addLog(e: React.FormEvent) {
    e.preventDefault()
    const to = pageTo.trim() ? toInt(pageTo) : null
    const read = pages.trim() ? toInt(pages) : 0
    if (!isISODate(date)) return setError('Informe uma data válida.')
    if ((pageTo.trim() && to === null) || read === null) return setError('Use apenas números nas páginas.')
    if (to === null && !read && !chapter.trim()) return setError('Informe a página alcançada, as páginas lidas ou o capítulo.')
    setError(undefined)
    const ok = await actions.addReading(book, { logged_on: date, pages_read: read, page_to: to, chapter: chapter.trim(), note: logNote.trim() })
    if (ok !== null) { setPageTo(''); setPages(''); setChapter(''); setLogNote(''); actions.toast('Leitura registrada.') }
  }

  return (
    <div className="space-y-6">
      {percent !== null && (
        <div className="space-y-1.5">
          <ProgressBar percent={percent} label={`Progresso em ${book.title}`} />
          <p className="text-xs tabular-nums text-muted">{book.current_page} de {book.total_pages} páginas · {percent}%</p>
        </div>
      )}

      <form onSubmit={addLog} className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-4" noValidate>
        <h3 className="font-serif text-lg text-text">Registrar leitura</h3>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Cheguei à página"><Input inputMode="numeric" value={pageTo} onChange={(e) => setPageTo(e.target.value)} /></Field>
          <Field label="Páginas lidas"><Input inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value)} /></Field>
          <Field label="Capítulo"><Input maxLength={120} value={chapter} onChange={(e) => setChapter(e.target.value)} /></Field>
        </div>
        <Field label="Observação (opcional)"><Input maxLength={2000} value={logNote} onChange={(e) => setLogNote(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit">Registrar</Button>
      </form>

      <section aria-label="Anotações do livro" className="space-y-3">
        <h3 className="font-serif text-lg text-text">Anotações</h3>
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!noteBody.trim()) return
            const ok = await actions.saveBookNote(null, { book_id: book.id, body: noteBody.trim(), page_ref: notePage.trim() })
            if (ok) { setNoteBody(''); setNotePage('') }
          }}
        >
          <Textarea aria-label="Nova anotação" rows={3} placeholder="Uma frase, uma ideia, um propósito…" maxLength={20000} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} />
          <div className="flex gap-2">
            <Input aria-label="Página ou capítulo da anotação" placeholder="Página (opcional)" className="max-w-40" maxLength={40} value={notePage} onChange={(e) => setNotePage(e.target.value)} />
            <Button type="submit" variant="secondary">Adicionar anotação</Button>
          </div>
        </form>
        {notes.length > 0 && (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="whitespace-pre-line text-sm text-text">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">{n.page_ref ? `p. ${n.page_ref} · ` : ''}{formatNumericDate(n.created_at.slice(0, 10))}</p>
                </div>
                <IconButton label="Excluir anotação" className="size-8" onClick={() => void actions.deleteBookNote(n.id)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Histórico de leitura" className="space-y-2">
        <h3 className="font-serif text-lg text-text">Histórico</h3>
        {logs.length === 0 ? <p className="text-sm text-muted">Nenhuma leitura registrada ainda.</p> : (
          <ul className="divide-y divide-border">
            {logs.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="capitalize text-text">{formatFullDate(l.logged_on)}</span>
                  <span className="block text-xs text-muted">{[l.chapter && `Cap. ${l.chapter}`, l.page_to !== null && `até a p. ${l.page_to}`, l.pages_read > 0 && `${l.pages_read} pág.`, l.note].filter(Boolean).join(' · ')}</span>
                </span>
                <IconButton label="Excluir registro de leitura" className="size-8" onClick={() => void actions.deleteReading(l.id)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <Button variant="ghost" className="text-danger" onClick={() => setConfirm(true)}><Trash2 className="size-4" aria-hidden="true" />Excluir livro</Button>
        <Button variant="secondary" onClick={onEdit}><Pencil className="size-4" aria-hidden="true" />Editar livro</Button>
      </div>
      <ConfirmDialog open={confirm} title="Excluir livro?" message="O livro, seu histórico de leitura e suas anotações serão removidos. Esta ação não pode ser desfeita." onConfirm={async () => { if ((await actions.deleteBook(book)) !== null) onDeleted() }} onClose={() => setConfirm(false)} />
    </div>
  )
}

