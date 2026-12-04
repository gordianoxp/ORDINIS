import { useEffect, useMemo, useRef } from 'react'
import { formatTime, parseISO, WEEKDAY_SHORT, weekday, type ISODate } from '@/lib/dates'
import { moduleTint } from '@/components/ui/ModuleIcon'
import { cn } from '@/lib/utils'
import { isUntimed, itemStart, itemTitle } from '../lib/calendarItems'
import { layoutOverlaps } from '../lib/dayLayout'
import type { CalendarItem } from '../types'
import { CalendarItemChip, itemModule } from './CalendarItemChip'

const HOUR_H = 52
const SLOT_MIN = 30
const TASK_HABIT_MIN = 30

type Props = {
  days: ISODate[]
  today: ISODate
  nowMinutes: number
  byDay: Map<ISODate, CalendarItem[]>
  onOpenItem: (item: CalendarItem) => void
  onOpenDay?: (date: ISODate) => void
  onCreateAt: (date: ISODate, minutes: number) => void
}

function segment(item: CalendarItem): { start: number; end: number } {
  if (item.kind === 'event') return { start: item.startMin, end: Math.max(item.endMin, item.startMin + SLOT_MIN) }
  const start = itemStart(item)
  return { start, end: start + TASK_HABIT_MIN }
}

/** Grade de horas para as visões de dia e de semana. */
export function TimeGridView({ days, today, nowMinutes, byDay, onOpenItem, onOpenDay, onCreateAt }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Ao abrir, rola até um pouco antes do horário atual (ou 7h em outros dias)
  useEffect(() => {
    const target = days.includes(today) ? Math.max(0, nowMinutes - 90) : 7 * 60
    if (scrollRef.current) scrollRef.current.scrollTop = (target / 60) * HOUR_H
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days[0]])

  const laidOut = useMemo(
    () =>
      new Map(
        days.map((date) => {
          const timed = (byDay.get(date) ?? []).filter((item) => !isUntimed(item)).map((item) => ({ item, ...segment(item) }))
          return [date, layoutOverlaps(timed)] as const
        }),
      ),
    [days, byDay],
  )

  const columns = { gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }
  const minWidth = days.length > 1 ? 'min-w-[780px]' : ''

  return (
    <div className="overflow-x-auto card-surface rounded-xl border border-border bg-surface">
      <div className={minWidth}>
        <div className="grid border-b border-border bg-surface-muted/50" style={columns}>
          <div />
          {days.map((date) => {
            const isToday = date === today
            return (
              <div key={date} className="flex flex-col items-center gap-0.5 border-l border-border px-1 py-2">
                <span className="text-xs uppercase tracking-wide text-muted">{WEEKDAY_SHORT[weekday(date)]}</span>
                <button
                  type="button"
                  disabled={!onOpenDay}
                  onClick={() => onOpenDay?.(date)}
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full font-serif text-lg tabular-nums',
                    isToday ? 'bg-primary text-primary-fg' : 'text-text',
                    onOpenDay && !isToday && 'hover:bg-surface-muted',
                  )}
                >
                  {parseISO(date).d}
                </button>
              </div>
            )
          })}
        </div>

        <div className="grid border-b border-border" style={columns}>
          <div className="flex items-center justify-end px-2 text-[10px] uppercase tracking-wide text-muted">Dia todo</div>
          {days.map((date) => (
            <div key={date} className="flex min-h-9 flex-col gap-1 border-l border-border p-1">
              {(byDay.get(date) ?? []).filter(isUntimed).map((item) => (
                <CalendarItemChip key={item.key} item={item} onOpen={onOpenItem} />
              ))}
            </div>
          ))}
        </div>

        <div ref={scrollRef} className="max-h-[62dvh] overflow-y-auto">
          <div className="grid" style={columns}>
            <div className="relative" style={{ height: 24 * HOUR_H }}>
              {Array.from({ length: 23 }, (_, i) => i + 1).map((hour) => (
                <span
                  key={hour}
                  className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-muted"
                  style={{ top: hour * HOUR_H }}
                >
                  {formatTime(hour * 60)}
                </span>
              ))}
            </div>

            {days.map((date) => (
              <div
                key={date}
                role="presentation"
                onClick={(event) => {
                  if (event.target !== event.currentTarget) return
                  const y = event.clientY - event.currentTarget.getBoundingClientRect().top
                  onCreateAt(date, Math.floor(y / HOUR_H * (60 / SLOT_MIN)) * SLOT_MIN)
                }}
                className="relative cursor-cell border-l border-border"
                style={{
                  height: 24 * HOUR_H,
                  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${HOUR_H - 1}px, var(--border) ${HOUR_H - 1}px, var(--border) ${HOUR_H}px)`,
                }}
              >
                {(laidOut.get(date) ?? []).map(({ item, start, end, col, cols }) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onOpenItem(item)}
                    title={`${formatTime(start)} · ${itemTitle(item)}`}
                    className="absolute overflow-hidden rounded-md border border-surface px-1.5 py-1 text-left text-[11px] leading-tight"
                    style={{
                      top: (start / 60) * HOUR_H,
                      height: Math.max(((end - start) / 60) * HOUR_H - 2, 22),
                      left: `calc(${(col / cols) * 100}% + 1px)`,
                      width: `calc(${100 / cols}% - 3px)`,
                      ...moduleTint(itemModule(item), 22),
                    }}
                  >
                    <span className={cn('block truncate font-medium text-text', item.kind === 'habit' && item.done && 'line-through opacity-70')}>
                      {itemTitle(item)}
                    </span>
                    <span className="block truncate tabular-nums text-text opacity-70">
                      {formatTime(start)}
                      {item.kind === 'event' ? `–${formatTime(item.endMin % 1441)}` : ''}
                    </span>
                  </button>
                ))}

                {date === today && (
                  <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: (nowMinutes / 60) * HOUR_H }} aria-hidden="true">
                    <div className="relative h-px bg-danger">
                      <span className="absolute -left-1 -top-[3px] size-[7px] rounded-full bg-danger" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
