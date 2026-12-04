import { MapPin } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { EmptyArt } from '@/components/ui/EmptyArt'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { addDays, formatFullDate, type ISODate } from '@/lib/dates'
import { itemTitle } from '../lib/calendarItems'
import type { CalendarItem } from '../types'
import { itemModule, itemTime } from './CalendarItemChip'

const KIND_LABEL = { event: 'Evento', task: 'Prazo de tarefa', habit: 'Hábito' } as const

type Props = { from: ISODate; to: ISODate; today: ISODate; byDay: Map<ISODate, CalendarItem[]>; onOpenItem: (item: CalendarItem) => void }

export function AgendaView({ from, to, today, byDay, onOpenItem }: Props) {
  const days: ISODate[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) if ((byDay.get(d) ?? []).length > 0) days.push(d)

  if (days.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 py-12 text-center">
        <EmptyArt kind="calendar" />
        <div>
          <p className="font-serif text-lg text-text">Agenda livre</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Nada programado para os próximos 30 dias. Use “Novo evento” para marcar um compromisso.</p>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      {days.map((date) => (
        <section key={date} aria-label={formatFullDate(date)}>
          <h2 className="mb-2 flex items-baseline gap-2 font-serif text-lg font-medium capitalize text-text">
            {formatFullDate(date)}
            {date === today && <span className="rounded-full bg-primary px-2 py-0.5 font-sans text-xs font-normal normal-case text-primary-fg">Hoje</span>}
          </h2>
          <Card className="divide-y divide-border p-0 sm:p-0">
            {(byDay.get(date) ?? []).map((item) => (
              <button key={item.key} type="button" onClick={() => onOpenItem(item)} className="flex w-full items-start gap-4 px-4 py-3 text-left transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-surface-muted/60">
                <span className="w-14 shrink-0 pt-0.5 text-sm tabular-nums text-muted">{itemTime(item) || 'Dia todo'}</span>
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: moduleColor(itemModule(item)) }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-text">{itemTitle(item)}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                    <span>{KIND_LABEL[item.kind]}</span>
                    {item.kind === 'event' && item.event.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden="true" />
                        {item.event.location}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))}
          </Card>
        </section>
      ))}
    </div>
  )
}
