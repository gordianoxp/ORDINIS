import { Check, ListChecks, Repeat } from 'lucide-react'
import { moduleTint, type ModuleKey } from '@/components/ui/ModuleIcon'
import { formatTime } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { itemStart, itemTitle } from '../lib/calendarItems'
import type { CalendarItem } from '../types'

export const itemModule = (item: CalendarItem): ModuleKey =>
  item.kind === 'event' ? 'calendar' : item.kind === 'task' ? 'tasks' : 'habits'

export function itemTime(item: CalendarItem): string {
  const start = itemStart(item)
  return start < 0 ? '' : formatTime(start)
}

type Props = {
  item: CalendarItem
  onOpen: (item: CalendarItem) => void
  draggable?: boolean
  onDragStart?: (item: CalendarItem) => void
  className?: string
}

/** Item compacto (visão mensal): cor do módulo, hora e título. */
export function CalendarItemChip({ item, onOpen, draggable, onDragStart, className }: Props) {
  const time = itemTime(item)
  const done = item.kind === 'habit' && item.done
  return (
    <button
      type="button"
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', item.key)
        onDragStart?.(item)
      }}
      onClick={() => onOpen(item)}
      title={`${time ? `${time} · ` : ''}${itemTitle(item)}`}
      className={cn(
        'flex w-full min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] leading-tight',
        item.kind === 'event' && item.allDay && 'font-medium',
        draggable && 'cursor-grab active:cursor-grabbing',
        className,
      )}
      style={moduleTint(itemModule(item), item.kind === 'event' && item.allDay ? 26 : 14)}
    >
      {item.kind === 'task' && <ListChecks className="size-3 shrink-0" aria-hidden="true" />}
      {item.kind === 'habit' && (done ? <Check className="size-3 shrink-0" aria-hidden="true" /> : <Repeat className="size-3 shrink-0" aria-hidden="true" />)}
      {time && <span className="shrink-0 tabular-nums opacity-80">{time}</span>}
      <span className={cn('truncate text-text', done && 'line-through opacity-70')}>{itemTitle(item)}</span>
    </button>
  )
}
