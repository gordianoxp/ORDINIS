import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, HandHeart, Heart, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { formatDayMonth } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { PRAYER_CATEGORIES, SYSTEM_PRAYERS } from '../content/prayers'
import { ConfirmDialog, Chips, SpEmpty, normalize } from '../components/common'
import { usePersonalPrayers, usePrayerFavorites, usePrayerLogs, useSpiritualActions } from '../hooks/useSpiritual'
import type { LibraryPrayer, SpPrayer } from '../types'

const PERSONAL_CATEGORY = 'pessoais'
const categoryName = (slug: string) => PRAYER_CATEGORIES.find((c) => c.slug === slug)?.name ?? (slug === PERSONAL_CATEGORY ? 'Minhas orações' : slug)

function toLibrary(personal: SpPrayer[]): LibraryPrayer[] {
  const system: LibraryPrayer[] = SYSTEM_PRAYERS.map((p) => ({
    key: `s:${p.slug}`,
    slug: p.slug,
    title: p.title,
    body: p.body,
    categorySlug: p.category,
    categoryName: categoryName(p.category),
    source: p.source,
    personal: false,
    language: p.language,
  }))
  const mine: LibraryPrayer[] = personal.map((p) => ({
    key: `p:${p.id}`,
    id: p.id,
    title: p.title,
    body: p.body,
    categorySlug: PERSONAL_CATEGORY,
    categoryName: 'Minhas orações',
    source: p.source || 'Texto cadastrado por você.',
    personal: true,
    language: 'pt-BR',
  }))
  return [...system, ...mine]
}

const target = (p: LibraryPrayer) => (p.slug ? { slug: p.slug } : { id: p.id })

export function PrayersPage() {
  usePageTitle('Orações')
  const { today } = useToday()
  const [params, setParams] = useSearchParams()
  const personalQuery = usePersonalPrayers()
  const favoritesQuery = usePrayerFavorites()
  const logsQuery = usePrayerLogs()
  const actions = useSpiritualActions()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [formOpen, setFormOpen] = useState<{ open: boolean; prayer: SpPrayer | null }>({ open: false, prayer: null })
  const [confirm, setConfirm] = useState<SpPrayer | null>(null)

  const library = useMemo(() => toLibrary(personalQuery.data ?? []), [personalQuery.data])
  const favorites = useMemo(() => {
    const set = new Set<string>()
    for (const f of favoritesQuery.data ?? []) set.add(f.system_slug ? `s:${f.system_slug}` : `p:${f.prayer_id}`)
    return set
  }, [favoritesQuery.data])

  const openKey = params.get('oracao')
  const opened = library.find((p) => p.key === openKey) ?? null
  const close = () => setParams((prev) => { const next = new URLSearchParams(prev); next.delete('oracao'); return next }, { replace: true })
  const open = (p: LibraryPrayer) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('oracao', p.key); return next }, { replace: true })

  const filtered = useMemo(() => {
    const q = normalize(search.trim())
    return library.filter((p) => {
      if (category === 'favorites' && !favorites.has(p.key)) return false
      if (category !== 'all' && category !== 'favorites' && p.categorySlug !== category) return false
      return !q || normalize(p.title).includes(q) || normalize(p.body).includes(q)
    })
  }, [library, search, category, favorites])

  const categories = [
    { value: 'all', label: 'Todas' },
    { value: 'favorites', label: 'Favoritas' },
    ...PRAYER_CATEGORIES.map((c) => ({ value: c.slug as string, label: c.name })),
    { value: PERSONAL_CATEGORY, label: 'Minhas orações' },
  ]

  const recentLogs = (logsQuery.data ?? []).slice(0, 8)
  const titleOfLog = (log: { system_slug: string | null; prayer_id: string | null }) =>
    log.system_slug ? (SYSTEM_PRAYERS.find((p) => p.slug === log.system_slug)?.title ?? log.system_slug) : (personalQuery.data?.find((p) => p.id === log.prayer_id)?.title ?? 'Oração')

  return (
    <div className="space-y-6">
      <PageHeader title="Orações" description="Orações tradicionais da Igreja e as suas próprias, reunidas em um só lugar.">
        <Button onClick={() => setFormOpen({ open: true, prayer: null })}>
          <Plus className="size-4" aria-hidden="true" />
          Nova oração
        </Button>
      </PageHeader>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input type="search" aria-label="Buscar orações por nome ou conteúdo" placeholder="Buscar por nome ou conteúdo" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Chips label="Filtrar por categoria" value={category} onChange={setCategory} options={categories} />

      {personalQuery.isError && <Alert>Não foi possível carregar as suas orações pessoais. Confira se a migração da Vida Espiritual foi aplicada. As orações da tradição continuam disponíveis.</Alert>}

      {personalQuery.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando orações…" /></div>
      ) : filtered.length === 0 ? (
        <SpEmpty icon={HandHeart} title="Nenhuma oração encontrada" text={category === 'favorites' ? 'Marque o coração em uma oração para encontrá-la aqui.' : category === PERSONAL_CATEGORY ? 'Cadastre uma oração do seu devocionário, com o texto da sua fonte de confiança.' : 'Tente outro nome ou termo.'} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {filtered.map((p) => (
            <li key={p.key}>
              <div className="card-surface card-interactive relative rounded-xl border border-border bg-surface">
                <button type="button" onClick={() => open(p)} className="block w-full rounded-xl p-4 pr-14 text-left">
                  <span className="font-serif text-lg font-medium text-text">{p.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                    <span>{p.categoryName}</span>
                    {p.language === 'la' && <span className="rounded-full bg-surface-muted px-2 py-0.5">Latim</span>}
                  </span>
                  <span className="mt-2 line-clamp-2 block whitespace-pre-line text-sm text-muted">{p.body}</span>
                </button>
                <IconButton
                  label={favorites.has(p.key) ? `Remover ${p.title} das favoritas` : `Favoritar ${p.title}`}
                  aria-pressed={favorites.has(p.key)}
                  className="absolute right-2 top-2"
                  onClick={() => void actions.setFavorite(target(p), !favorites.has(p.key))}
                >
                  <Heart className={cn('size-[18px]', favorites.has(p.key) && 'fill-gold text-gold')} aria-hidden="true" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {recentLogs.length > 0 && (
        <Card>
          <h2 className="font-serif text-lg font-medium text-text">Orações rezadas recentemente</h2>
          <ul className="mt-3 divide-y divide-border">
            {recentLogs.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-text">{titleOfLog(log)}</span>
                <span className="flex shrink-0 items-center gap-1 text-muted">
                  {formatDayMonth(log.prayed_on)}
                  <IconButton label="Remover registro" className="size-7" onClick={() => void actions.deletePrayerLog(log.id)}>
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </IconButton>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog open={opened !== null} onClose={close} title={opened?.title ?? 'Oração'} description={opened?.categoryName} size="lg">
        {opened && (
          <div className="space-y-5">
            <p lang={opened.language === 'la' ? 'la' : 'pt-BR'} className="whitespace-pre-line font-serif text-[1.15rem] leading-relaxed text-text">{opened.body}</p>
            <p className="border-t border-border pt-3 text-xs text-muted">{opened.source}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button onClick={async () => { if ((await actions.logPrayer(target(opened), today)) !== null) actions.toast('Registrado.') }}>
                  <Check className="size-4" aria-hidden="true" />
                  Rezei esta oração
                </Button>
                <Button variant="secondary" onClick={() => void actions.setFavorite(target(opened), !favorites.has(opened.key))}>
                  <Heart className={cn('size-4', favorites.has(opened.key) && 'fill-gold text-gold')} aria-hidden="true" />
                  {favorites.has(opened.key) ? 'Favorita' : 'Favoritar'}
                </Button>
              </div>
              {opened.personal && (
                <div className="flex gap-1">
                  <IconButton label="Editar oração" onClick={() => { const p = personalQuery.data?.find((x) => x.id === opened.id) ?? null; close(); setFormOpen({ open: true, prayer: p }) }}><Pencil className="size-4" aria-hidden="true" /></IconButton>
                  <IconButton label="Excluir oração" onClick={() => { const p = personalQuery.data?.find((x) => x.id === opened.id) ?? null; close(); setConfirm(p) }}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={formOpen.open} onClose={() => setFormOpen({ open: false, prayer: null })} title={formOpen.prayer ? 'Editar oração' : 'Nova oração'} description="Use o texto da sua fonte de confiança." size="lg">
        <PrayerForm prayer={formOpen.prayer} onClose={() => setFormOpen({ open: false, prayer: null })} />
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        title="Excluir oração?"
        message="A oração, seus favoritos e registros de recitação serão removidos. Esta ação não pode ser desfeita."
        onConfirm={() => (confirm ? actions.deletePrayer(confirm) : undefined)}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}

function PrayerForm({ prayer, onClose }: { prayer: SpPrayer | null; onClose: () => void }) {
  const actions = useSpiritualActions()
  const [title, setTitle] = useState(prayer?.title ?? '')
  const [body, setBody] = useState(prayer?.body ?? '')
  const [category, setCategory] = useState(prayer?.category ?? PERSONAL_CATEGORY)
  const [source, setSource] = useState(prayer?.source ?? '')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Dê um nome à oração.')
    if (!body.trim()) return setError('Escreva o texto da oração.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.savePrayer(prayer, { title: title.trim(), body: body.trim(), category, source: source.trim() })
    setBusy(false)
    if (saved) {
      actions.toast('Oração salva.')
      onClose()
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Nome"><Input autoFocus maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Categoria">
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value={PERSONAL_CATEGORY}>Minhas orações</option>
          {PRAYER_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Texto"><Textarea rows={10} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      <Field label="Fonte (opcional)" hint="Ex.: livro, edição ou site de onde tirou o texto."><Input maxLength={300} value={source} onChange={(e) => setSource(e.target.value)} /></Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button>
        <Button type="submit" loading={busy}>Salvar</Button>
      </div>
    </form>
  )
}
