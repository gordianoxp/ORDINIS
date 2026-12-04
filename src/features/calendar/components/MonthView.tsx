import { useState } from 'react'
import { Plus } from 'lucide-react'
import { parseISO, WEEKDAY_SHORT, weekdayOrder, type ISODate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { CalendarItem } from '../types'
import { CalendarItemChip } from './CalendarItemChip'

type Props = {
  weeks: ISODate[][]
  focus: ISODate
  today: ISODate
  weekStartsOn: 0 | 1
  byDay: Map<ISODate, CalendarItem[]>
  onOpenItem: (item: CalendarItem) => void
  onOpenDay: (date: ISODate) => void
  onCreate: (date: ISODate) => void
  onMoveEvent: (item: CalendarItem, target: ISODate) => void
}

const MAX_VISIBLE = 3

export function MonthView({ weeks, focus, today, weekStartsOn, byDay, onOpenItem, onOpenDay, onCreate, onMoveEvent }: Props) {
  const [dragging, setDragging] = useState<CalendarItem | null>(null)
  const [overDay, setOverDay] = useState<ISODate | null>(null)
  const focusMonth = focus.slice(0, 7)

  return (
    <div className="overflow-x-auto card-surface rounded-xl border border-border bg-surface">
      <div className="min-w-[680px]">
        <div className="grid grid-cols-7 border-b border-border bg-surface-muted/50">
          {weekdayOrder(weekStartsOn).map((d) => (
            <div key={d} className="px-2 py-2 text-center text-xs font-medium uppercase tracking-wide text-muted">
              {WEEKDAY_SHORT[d]}
            </div>
          ))}
        </div>
        {weeks.map((week, row) => (
          <div key={week[0]} className={cn('grid grid-cols-7', row > 0 && 'border-t border-border')}>
            {week.map((date, col) => {
              const items = byDay.get(date) ?? []
              const extra = items.length - MAX_VISIBLE
              const inMonth = date.slice(0, 7) === focusMonth
              const isToday = date === today
              return (
                <div
                  key={date}
                  onDragOver={(event) => {
                    if (!dragging) return
                    event.preventDefault()
                    setOverDay(date)
                  }}
                  onDragLeave={() => setOverDay((d) => (d === date ? null : d))}
                  onDrop={(event) => {
                    event.preventDefault()
                    setOverDay(null)
                    if (dragging) onMoveEvent(dragging, date)
                    setDragging(null)
                  }}
                  className={cn(
                    'group relative flex min-h-28 flex-col gap-1 p-1.5',
                    col > 0 && 'border-l border-border',
                    !inMonth && 'bg-surface-muted/30',
                    overDay === date && 'bg-accent-soft',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenDay(date)}
                      aria-label={`Abrir o dia ${parseISO(date).d}`}
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                        isToday ? 'bg-primary font-medium text-primary-fg' : inMonth ? 'text-text hover:bg-surface-muted' : 'text-muted hover:bg-surface-muted',
                      )}
                    >
                      {parseISO(date).d}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreate(date)}
                      aria-label={`Novo evento em ${parseISO(date).d}`}
                      className="flex size-6 items-center justify-center rounded-full text-muted opacity-0 transition-opacity hover:bg-surface-muted hover:text-text focus:opacity-100 group-hover:opacity-100"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {items.slice(0, MAX_VISIBLE).map((item) => (
                    <CalendarItemChip
                      key={item.key}
                      item={item}
                      onOpen={onOpenItem}
                      draggable={item.kind === 'event' && !item.recurring}
                      onDragStart={setDragging}
                    />
                  ))}
                  {extra > 0 && (
                    <button type="button" onClick={() => onOpenDay(date)} className="rounded px-1.5 text-left text-[11px] text-muted hover:text-text">
                      +{extra} {extra === 1 ? 'item' : 'itens'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
