import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Info } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { addDays, addMonths, formatFullDate, formatMonthYear, monthGrid, parseISO, WEEKDAY_LETTER, weekdayOrder } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { ColorDot } from '../components/common'
import { useFixedFeasts } from '../hooks/useSpiritual'
import { COLOR_LABEL, RANK_LABEL, liturgicalDay, type LiturgicalDay } from '../lib/liturgy'

function DayDetails({ day }: { day: LiturgicalDay }) {
  return (
    <Card className="space-y-4">
      <div>
        <p className="text-xs capitalize text-muted">{formatFullDate(day.date)}</p>
        <h2 className="mt-1 font-serif text-2xl leading-tight text-text">{day.title}</h2>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div><dt className="text-xs text-muted">Tempo litúrgico</dt><dd className="text-text">{day.seasonLabel}</dd></div>
        <div><dt className="text-xs text-muted">Classe</dt><dd className="text-text">{RANK_LABEL[day.rank]}</dd></div>
        <div><dt className="text-xs text-muted">Cor litúrgica</dt><dd className="flex items-center gap-2 text-text"><ColorDot color={day.color} />{COLOR_LABEL[day.color]}</dd></div>
        <div><dt className="text-xs text-muted">Natureza</dt><dd className="text-text">{day.kind === 'sunday' ? 'Domingo' : day.kind === 'feria' ? 'Feria' : day.kind === 'solemn' ? 'Dia maior' : 'Festa'}</dd></div>
      </dl>
      {day.commemorations.length > 0 && (
        <div>
          <p className="text-xs text-muted">Comemorações e ocorrências</p>
          <ul className="mt-1 list-inside list-disc text-sm text-text">{day.commemorations.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
      {day.notes.map((n) => <p key={n} className="text-sm text-muted">{n}</p>)}
      {day.check && (
        <p className="flex items-start gap-2 rounded-lg bg-surface-muted/60 px-3 py-2 text-xs text-muted">
          <Info className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden="true" />
          Classe ou ocorrência a conferir no Ordo ou Missal de 1962 do ano corrente.
        </p>
      )}
    </Card>
  )
}

export function LiturgicalCalendarPage() {
  usePageTitle('Calendário litúrgico')
  const { today, weekStartsOn } = useToday()
  const { feasts, failed, loading } = useFixedFeasts()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState(today)

  const days = useMemo(() => {
    const map = new Map<string, LiturgicalDay>()
    for (const row of monthGrid(`${month}-01`, weekStartsOn).flat()) map.set(row, liturgicalDay(row, feasts))
    return map
  }, [month, feasts, weekStartsOn])
  const selectedDay = days.get(selected) ?? liturgicalDay(selected, feasts)
  const highlights = [...days.values()].filter((d) => d.date.slice(0, 7) === month && (d.rank === 'I' || (d.rank === 'II' && d.kind !== 'feria')))

  const goto = (date: string) => { setSelected(date); setMonth(date.slice(0, 7)) }

  return (
    <div className="space-y-6">
      <PageHeader title="Calendário litúrgico" description="Calendário Romano de 1962 (Missal de São João XXIII).">
        <Button variant="secondary" onClick={() => goto(today)}>Hoje</Button>
      </PageHeader>

      <div role="note" className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3 text-sm text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
        <p>Esta é a forma extraordinária do Rito Romano, <strong className="text-text">sem</strong> misturar com o calendário reformado posterior ao Concílio Vaticano II. Tempos, domingos e Têmporas são calculados; o santoral exibido cobre as festas principais. Santos de menor classe e transferências devem ser conferidos em um Ordo.</p>
      </div>

      {failed && <Alert>Não foi possível carregar o santoral. O ciclo temporal (tempos, domingos, Têmporas) continua sendo exibido. Confira se a migração da Vida Espiritual foi aplicada.</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <IconButton label="Mês anterior" onClick={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))}><ChevronLeft className="size-5" aria-hidden="true" /></IconButton>
              <h2 aria-live="polite" className="font-serif text-lg font-medium capitalize text-text">{formatMonthYear(`${month}-01`)}</h2>
              <IconButton label="Próximo mês" onClick={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))}><ChevronRight className="size-5" aria-hidden="true" /></IconButton>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-hidden="true">{weekdayOrder(weekStartsOn).map((d, i) => <span key={i}>{WEEKDAY_LETTER[d]}</span>)}</div>
            <div className={cn('mt-1 grid grid-cols-7 gap-1', loading && 'opacity-60')}>
              {[...days.values()].map((day) => {
                const inMonth = day.date.slice(0, 7) === month
                const major = day.rank === 'I'
                return (
                  <button
                    key={day.date}
                    type="button"
                    aria-pressed={selected === day.date}
                    aria-label={`${formatFullDate(day.date)}: ${day.title}, ${RANK_LABEL[day.rank]}, ${COLOR_LABEL[day.color]}`}
                    onClick={() => setSelected(day.date)}
                    className={cn(
                      'relative flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border text-sm tabular-nums transition-colors',
                      !inMonth && 'opacity-30',
                      selected === day.date ? 'border-primary/60 bg-primary/15' : 'border-transparent hover:bg-surface-muted',
                      day.date === today && 'ring-2 ring-gold/60 ring-offset-1 ring-offset-surface',
                    )}
                  >
                    <span className={cn(major && 'font-semibold text-text')}>{parseISO(day.date).d}</span>
                    <ColorDot color={day.color} className={cn('size-2', day.kind === 'feria' && 'opacity-60')} />
                  </button>
                )
              })}
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted" aria-label="Legenda das cores litúrgicas">
              {(Object.keys(COLOR_LABEL) as Array<keyof typeof COLOR_LABEL>).map((c) => <li key={c} className="flex items-center gap-1.5"><ColorDot color={c} />{COLOR_LABEL[c]}</li>)}
            </ul>
          </Card>

          <Card>
            <h2 className="font-serif text-lg font-medium text-text">Principais celebrações do mês</h2>
            {highlights.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nenhuma celebração de I ou II classe neste mês.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {highlights.map((d) => (
                  <li key={d.date}>
                    <button type="button" onClick={() => setSelected(d.date)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-text">
                      <span className="w-8 shrink-0 text-right font-serif text-lg tabular-nums text-gold">{parseISO(d.date).d}</span>
                      <ColorDot color={d.color} />
                      <span className="min-w-0 flex-1 truncate text-text">{d.title}</span>
                      <span className="shrink-0 text-xs text-muted">{RANK_LABEL[d.rank]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-3 lg:sticky lg:top-6 lg:self-start">
          <DayDetails day={selectedDay} />
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => goto(addDays(selected, -1))}><ChevronLeft className="size-4" aria-hidden="true" />Dia anterior</Button>
            <Button variant="ghost" onClick={() => goto(addDays(selected, 1))}>Dia seguinte<ChevronRight className="size-4" aria-hidden="true" /></Button>
          </div>
        </div>
      </div>
    </div>
  )
}
