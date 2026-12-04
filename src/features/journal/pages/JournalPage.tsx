import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, ListOrdered, NotebookPen, Plus, Search } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Spinner } from '@/components/ui/Spinner'
import { addMonths, formatFullDate, formatMonthYear, monthGrid, parseISO, WEEKDAY_LETTER, weekdayOrder } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { JournalDialog } from '../components/JournalDialog'
import { useJournalEntries } from '../hooks/useJournal'
import { allTags, daysWithEntries, download, excerpt, filterEntries, groupByMonth, toJson, toMarkdown } from '../lib/journalLib'
import type { JournalEntry } from '../types'

function EntryCard({ entry, onOpen }: { entry: JournalEntry; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="block w-full card-surface rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-muted/50">
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-serif text-lg font-medium text-text">{entry.title || 'Sem título'}</span>
        <span className="shrink-0 text-xs capitalize text-muted">{formatFullDate(entry.entry_date)}</span>
      </span>
      {entry.body && <span className="mt-1 line-clamp-3 block whitespace-pre-line text-sm text-muted">{excerpt(entry.body)}</span>}
      {entry.tags.length > 0 && <span className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted">{entry.tags.map((t) => <span key={t}>#{t}</span>)}</span>}
    </button>
  )
}

export function JournalPage() {
  usePageTitle('Diário')
  const { today, weekStartsOn } = useToday()
  const query = useJournalEntries()
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; entry: JournalEntry | null; date?: string }>({ open: false, entry: null })

  const entries = useMemo(() => query.data ?? [], [query.data])
  const filtered = useMemo(() => filterEntries(entries, search, tag), [entries, search, tag])
  const tags = useMemo(() => allTags(entries), [entries])
  const marked = useMemo(() => daysWithEntries(filtered), [filtered])
  const open = (entry: JournalEntry | null, date?: string) => setDialog({ open: true, entry, date })

  return (
    <div className="space-y-6">
      <PageHeader title="Diário" description="Um espaço privado para escrever, lembrar e refletir.">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={entries.length === 0} onClick={() => download('diario-ordinis.md', toMarkdown(entries), 'text/markdown')}><Download className="size-4" aria-hidden="true" />Exportar (Markdown)</Button>
          <Button variant="secondary" disabled={entries.length === 0} onClick={() => download('diario-ordinis.json', toJson(entries), 'application/json')}>JSON</Button>
          <Button onClick={() => open(null, view === 'calendar' ? (selected ?? undefined) : undefined)}><Plus className="size-4" aria-hidden="true" />Novo registro</Button>
        </div>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Modo de exibição" value={view} onChange={setView} options={[
          { value: 'list', label: (<><ListOrdered className="size-4" aria-hidden="true" />Cronológico</>) },
          { value: 'calendar', label: (<><CalendarDays className="size-4" aria-hidden="true" />Calendário</>) },
        ]} />
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input type="search" aria-label="Pesquisar no diário" placeholder="Pesquisar" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      {tags.length > 0 && (
        <div role="group" aria-label="Filtrar por etiqueta" className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} className={cn('rounded-full border px-3 py-1 text-sm transition-colors', tag === t ? 'border-primary bg-primary text-primary-fg' : 'border-border text-muted hover:text-text')}>#{t}</button>
          ))}
        </div>
      )}

      {query.isPending ? (
        <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando diário…" /></div>
      ) : query.isError ? (
        <Alert>Não foi possível carregar o diário. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : entries.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl" style={{ backgroundColor: 'color-mix(in srgb, var(--m-diary) 14%, var(--surface))' }}><NotebookPen className="size-7" style={{ color: 'var(--m-diary)' }} strokeWidth={1.5} aria-hidden="true" /></span>
          <div><p className="font-serif text-xl text-text">Seu diário está em branco</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted">Escreva sobre o seu dia, uma ideia ou algo que não quer esquecer. Só você tem acesso.</p></div>
          <Button onClick={() => open(null)}>Escrever o primeiro registro</Button>
        </Card>
      ) : view === 'list' ? (
        filtered.length === 0 ? (
          <Card><p className="text-sm text-muted">Nenhum registro corresponde à busca.</p></Card>
        ) : (
          <div className="space-y-6">
            {groupByMonth(filtered).map((group) => (
              <section key={group.month} aria-label={formatMonthYear(`${group.month}-01`)}>
                <h2 className="mb-3 font-serif text-xl font-medium capitalize text-text">{formatMonthYear(`${group.month}-01`)}</h2>
                <ul className="space-y-3">{group.entries.map((entry) => <li key={entry.id}><EntryCard entry={entry} onOpen={() => open(entry)} /></li>)}</ul>
              </section>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <IconButton label="Mês anterior" onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}><ChevronLeft className="size-5" aria-hidden="true" /></IconButton>
              <h2 aria-live="polite" className="font-serif text-lg font-medium capitalize text-text">{formatMonthYear(`${month}-01`)}</h2>
              <IconButton label="Próximo mês" onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}><ChevronRight className="size-5" aria-hidden="true" /></IconButton>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted" aria-hidden="true">{weekdayOrder(weekStartsOn).map((d, i) => <span key={i}>{WEEKDAY_LETTER[d]}</span>)}</div>
            <div className="mt-1.5 grid grid-cols-7 gap-1.5">
              {monthGrid(`${month}-01`, weekStartsOn).flat().map((date) => {
                const inMonth = date.slice(0, 7) === month
                const has = marked.has(date)
                return (
                  <button key={date} type="button" aria-pressed={selected === date} aria-label={`${formatFullDate(date)}${has ? ': com registros' : ''}`} onClick={() => setSelected(selected === date ? null : date)}
                    className={cn('relative flex aspect-square items-center justify-center rounded-lg border text-sm tabular-nums transition-colors', !inMonth && 'opacity-30', selected === date ? 'border-primary bg-accent-soft' : 'border-transparent hover:bg-surface-muted', date === today && 'ring-2 ring-ring ring-offset-1 ring-offset-surface')}>
                    {parseISO(date).d}
                    {has && <span className="absolute bottom-1 size-1.5 rounded-full" style={{ backgroundColor: 'var(--m-diary)' }} />}
                  </button>
                )
              })}
            </div>
          </Card>
          {selected ? (
            <section aria-label={formatFullDate(selected)} className="space-y-3">
              <div className="flex items-center justify-between gap-2"><h2 className="font-serif text-lg capitalize text-text">{formatFullDate(selected)}</h2><Button variant="secondary" onClick={() => open(null, selected)}><Plus className="size-4" aria-hidden="true" />Registro neste dia</Button></div>
              {filtered.filter((e) => e.entry_date === selected).length === 0 ? <p className="text-sm text-muted">Nenhum registro neste dia.</p> : (
                <ul className="space-y-3">{filtered.filter((e) => e.entry_date === selected).map((entry) => <li key={entry.id}><EntryCard entry={entry} onOpen={() => open(entry)} /></li>)}</ul>
              )}
            </section>
          ) : <p className="text-sm text-muted">Toque em um dia para ver os registros. Os pontos marcam os dias com texto.</p>}
        </div>
      )}

      <JournalDialog open={dialog.open} entry={dialog.entry} defaultDate={dialog.date} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
    </div>
  )
}
