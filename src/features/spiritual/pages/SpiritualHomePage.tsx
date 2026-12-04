import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Cross, HandHeart, Library, ScrollText } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/Card'
import { CheckButton } from '@/components/ui/CheckButton'
import { formatDayMonth, formatFullDate, weekday } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { findSystemPrayer } from '../content/prayers'
import { MYSTERY_SETS, mysterySetForWeekday } from '../content/rosary'
import { ColorDot, ProgressBar } from '../components/common'
import { SPIRITUAL_SECTIONS } from '../components/SpiritualShell'
import {
  useBooks,
  useFixedFeasts,
  usePersonalPrayers,
  usePrayerFavorites,
  useRosaryLogs,
  useRosaryScheme,
  useRuleItems,
  useRuleLogs,
  useSpiritualActions,
} from '../hooks/useSpiritual'
import { COLOR_LABEL, RANK_LABEL, liturgicalDay, upcomingHighlights } from '../lib/liturgy'
import { progressPercent } from '../lib/reading'
import { todayEntries } from '../lib/rule'

/** Sugestões de oração por período do dia (apenas atalhos; nada é obrigatório). */
function suggestedSlugs(hour: number): string[] {
  if (hour < 11) return ['sinal-da-cruz', 'vinde-espirito-santo', 'anjo-da-guarda']
  if (hour < 15) return ['angelus', 'pai-nosso', 'ave-maria']
  if (hour < 19) return ['salve-rainha', 'memorare', 'alma-de-cristo']
  return ['ato-de-contricao', 'anjo-da-guarda', 'salve-regina']
}

export function SpiritualHomePage() {
  usePageTitle('Vida Espiritual')
  const { today, nowMinutes, weekStartsOn } = useToday()
  const { feasts } = useFixedFeasts()
  const scheme = useRosaryScheme()
  const actions = useSpiritualActions()
  const items = useRuleItems()
  const logs = useRuleLogs(today)
  const rosary = useRosaryLogs()
  const books = useBooks()
  const favorites = usePrayerFavorites()
  const personal = usePersonalPrayers()

  const day = useMemo(() => liturgicalDay(today, feasts), [today, feasts])
  const upcoming = useMemo(() => upcomingHighlights(today, feasts, 6).filter((d) => d.date !== today).slice(0, 5), [today, feasts])
  const entries = useMemo(() => todayEntries(items.data ?? [], logs.data ?? [], today, weekStartsOn), [items.data, logs.data, today, weekStartsOn])
  const set = MYSTERY_SETS[mysterySetForWeekday(weekday(today), scheme)]
  const lastRosary = rosary.data?.[0]
  const reading = (books.data ?? []).filter((b) => b.status === 'reading').slice(0, 3)

  const prayers = useMemo(() => {
    const favs = (favorites.data ?? []).map((f) => (f.system_slug ? { key: `s:${f.system_slug}`, title: findSystemPrayer(f.system_slug)?.title ?? f.system_slug } : { key: `p:${f.prayer_id}`, title: (personal.data ?? []).find((p) => p.id === f.prayer_id)?.title ?? 'Oração' }))
    const suggested = suggestedSlugs(Math.floor(nowMinutes / 60)).map((slug) => ({ key: `s:${slug}`, title: findSystemPrayer(slug)?.title ?? slug }))
    const seen = new Set<string>()
    return { favs: favs.slice(0, 4), suggested: suggested.filter((s) => !seen.has(s.key) && seen.add(s.key)) }
  }, [favorites.data, personal.data, nowMinutes])

  return (
    <div className="space-y-6">
      <PageHeader title="Vida Espiritual" description="Um espaço sereno para rezar, meditar e ordenar a vida diante de Deus." />

      <section aria-label="Hoje na liturgia" className="card-surface relative overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.18em] text-gold">Hoje na liturgia · rito romano de 1962</p>
          <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-text sm:text-4xl">{day.title}</h2>
          <p className="mt-1 text-sm capitalize text-muted">{formatFullDate(today)}</p>
          <div className="gold-rule my-4 max-w-xs" />
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text">
            <span className="flex items-center gap-2"><ColorDot color={day.color} />{COLOR_LABEL[day.color]}</span>
            <span>{RANK_LABEL[day.rank]}</span>
            <span className="text-muted">{day.seasonLabel}</span>
          </p>
          <Link to="calendario-liturgico" className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">Abrir o calendário<ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-text"><ScrollText className="size-5 text-gold" aria-hidden="true" />Regra de vida de hoje</h2>
            <Link to="regra-de-vida" className="text-sm text-primary hover:underline">Gerenciar</Link>
          </div>
          {items.isPending ? <p className="text-sm text-muted">Carregando…</p> : items.isError ? (
            <p className="text-sm text-muted">Não foi possível carregar. Confira se a migração da Vida Espiritual foi aplicada.</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted">{(items.data ?? []).length === 0 ? 'Você ainda não definiu uma regra de vida. Comece apenas com o que deseja viver.' : 'Nenhuma prática prevista para hoje.'}</p>
          ) : (
            <ul className="space-y-2.5">
              {entries.map(({ item, done }) => (
                <li key={item.id} className="flex items-start gap-3">
                  <CheckButton checked={done} label={`${item.title}: ${done ? 'feito' : 'a fazer'}`} color="#b89a55" onChange={(v) => void actions.setRuleLog(item.id, today, v)} />
                  <span className={cn('text-sm text-text', done && 'text-muted line-through decoration-gold/50')}>{item.title}{item.time_of_day && <span className="ml-2 text-xs text-muted">{item.time_of_day.slice(0, 5)}</span>}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col">
          <h2 className="mb-1 flex items-center gap-2 font-serif text-lg font-medium text-text"><Cross className="size-5 text-gold" aria-hidden="true" />Santo Rosário</h2>
          <p className="text-sm text-muted">Hoje, {set.name.toLowerCase()}.</p>
          <ol className="my-3 space-y-1 text-sm text-text">{set.mysteries.map((m, i) => <li key={m.title} className="flex gap-2"><span className="w-4 shrink-0 text-gold">{i + 1}.</span>{m.title}</li>)}</ol>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
            <Link to="rosario" className="btn-gradient inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-medium">Rezar agora</Link>
            {lastRosary && <span className="text-xs text-muted">Último registro: {formatDayMonth(lastRosary.prayed_on)}</span>}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-text"><HandHeart className="size-5 text-gold" aria-hidden="true" />Orações para agora</h2>
            <Link to="oracoes" className="text-sm text-primary hover:underline">Biblioteca</Link>
          </div>
          <ul className="flex flex-wrap gap-2">
            {[...prayers.favs, ...prayers.suggested].filter((p, i, all) => all.findIndex((x) => x.key === p.key) === i).map((p) => (
              <li key={p.key}><Link to={`oracoes?oracao=${encodeURIComponent(p.key)}`} className="inline-block rounded-full border border-border px-3 py-1.5 text-sm text-text transition-colors hover:border-gold/50 hover:bg-gold/10">{p.title}</Link></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Sugestões para o momento do dia, mais as suas favoritas.</p>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-text"><Library className="size-5 text-gold" aria-hidden="true" />Leitura em andamento</h2>
            <Link to="leituras" className="text-sm text-primary hover:underline">Leituras</Link>
          </div>
          {reading.length === 0 ? <p className="text-sm text-muted">Nenhum livro em leitura no momento.</p> : (
            <ul className="space-y-3">
              {reading.map((b) => {
                const p = progressPercent(b)
                return (
                  <li key={b.id}>
                    <p className="text-sm text-text">{b.title}</p>
                    {p !== null ? <div className="mt-1.5 space-y-1"><ProgressBar percent={p} label={`Progresso em ${b.title}`} /><p className="text-xs tabular-nums text-muted">{p}% · página {b.current_page}</p></div> : <p className="text-xs text-muted">Página {b.current_page}</p>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 font-serif text-lg font-medium text-text">Próximas celebrações</h2>
        {upcoming.length === 0 ? <p className="text-sm text-muted">Nada de destaque nos próximos dias.</p> : (
          <ul className="divide-y divide-border">
            {upcoming.map((d) => (
              <li key={d.date} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="w-14 shrink-0 text-muted">{formatDayMonth(d.date)}</span>
                <ColorDot color={d.color} />
                <span className="min-w-0 flex-1 truncate text-text">{d.title}</span>
                <span className="shrink-0 text-xs text-muted">{RANK_LABEL[d.rank]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section aria-label="Atalhos">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPIRITUAL_SECTIONS.map(({ path, label, icon: Icon, summary }) => (
            <li key={path}>
              <Link to={path} className="card-surface card-interactive flex h-full items-start gap-3 rounded-xl border border-border bg-surface p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gold/10 text-gold"><Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" /></span>
                <span><span className="block font-medium text-text">{label}</span><span className="block text-xs text-muted">{summary}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
