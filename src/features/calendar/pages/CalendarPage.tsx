import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { useToast } from '@/components/shared/Toast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Segmented } from '@/components/ui/Segmented'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { buildLogMaps } from '@/features/habits/lib/habitStats'
import { useHabitLogs, useHabits } from '@/features/habits/hooks/useHabits'
import { TaskDialog } from '@/features/tasks/components/TaskDialog'
import { useTasks } from '@/features/tasks/hooks/useTasks'
import type { Task } from '@/features/tasks/types'
import { safeTimezone } from '@/lib/date'
import {
  addDays, addMonths, diffDays, formatDayMonth, formatFullDate, formatMonthYear, monthGrid, weekDays, type ISODate,
} from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useNow } from '@/lib/useNow'
import { fromZoned, toZoned } from '@/lib/zoned'
import { AgendaView } from '../components/AgendaView'
import { EventDialog } from '../components/EventDialog'
import { MonthView } from '../components/MonthView'
import { TimeGridView } from '../components/TimeGridView'
import { useEventActions, useEvents } from '../hooks/useEvents'
import { buildCalendarItems, eventSpan } from '../lib/calendarItems'
import type { CalendarEvent, CalendarItem } from '../types'

type View = 'day' | 'week' | 'month' | 'agenda'
const AGENDA_DAYS = 30

function rangeFor(view: View, focus: ISODate, wso: 0 | 1): { from: ISODate; to: ISODate } {
  if (view === 'day') return { from: focus, to: focus }
  if (view === 'week') {
    const days = weekDays(focus, wso)
    return { from: days[0] ?? focus, to: days[6] ?? focus }
  }
  if (view === 'month') {
    const grid = monthGrid(focus, wso)
    return { from: grid[0]?.[0] ?? focus, to: grid.at(-1)?.[6] ?? focus }
  }
  return { from: focus, to: addDays(focus, AGENDA_DAYS - 1) }
}

function titleFor(view: View, focus: ISODate, from: ISODate, to: ISODate): string {
  if (view === 'month') return formatMonthYear(focus)
  if (view === 'day') return formatFullDate(focus)
  return `${formatDayMonth(from)} – ${formatDayMonth(to)}`
}

export function CalendarPage() {
  usePageTitle('Calendário')
  const navigate = useNavigate()
  const { toast } = useToast()
  const { data: profile } = useProfile()
  const wso = profile?.week_starts_on ?? 0
  const timeZone = safeTimezone(profile?.timezone)
  const now = useNow()
  const nowZoned = toZoned(now, timeZone)
  const today = nowZoned.date

  const [view, setView] = useState<View>('month')
  const [focus, setFocus] = useState<ISODate>(today)
  const [eventDialog, setEventDialog] = useState<{ open: boolean; event: CalendarEvent | null; date: ISODate; startMin?: number }>({
    open: false, event: null, date: today,
  })
  const [taskDialog, setTaskDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })

  const { from, to } = rangeFor(view, focus, wso)
  const eventsQuery = useEvents()
  const tasksQuery = useTasks()
  const habitsQuery = useHabits()
  const logsQuery = useHabitLogs(from, to)
  const eventActions = useEventActions()

  const byDay = useMemo(
    () =>
      buildCalendarItems({
        from, to, timeZone,
        events: eventsQuery.data ?? [],
        tasks: tasksQuery.data ?? [],
        habits: (habitsQuery.data ?? []).filter((h) => !h.archived_at),
        habitLogs: buildLogMaps(logsQuery.data ?? []),
      }),
    [from, to, timeZone, eventsQuery.data, tasksQuery.data, habitsQuery.data, logsQuery.data],
  )

  const step = (direction: -1 | 1) =>
    setFocus((current) =>
      view === 'day' ? addDays(current, direction)
      : view === 'week' ? addDays(current, 7 * direction)
      : view === 'month' ? addMonths(current, direction)
      : addDays(current, AGENDA_DAYS * direction),
    )

  const openNewEvent = (date: ISODate, startMin?: number) => setEventDialog({ open: true, event: null, date, startMin })
  const openDay = (date: ISODate) => {
    setFocus(date)
    setView('day')
  }

  function openItem(item: CalendarItem) {
    if (item.kind === 'event') setEventDialog({ open: true, event: item.event, date: item.date })
    else if (item.kind === 'task') setTaskDialog({ open: true, task: item.task })
    else navigate('/habitos')
  }

  /** Arrastar um evento no mês: muda apenas os dias, mantendo os horários. */
  function moveEvent(item: CalendarItem, target: ISODate) {
    if (item.kind !== 'event' || item.recurring) {
      if (item.kind === 'event') toast('Eventos que se repetem são alterados pelo formulário de edição.', 'error')
      return
    }
    const delta = diffDays(target, item.date)
    if (delta === 0) return
    const span = eventSpan(item.event, timeZone)
    const startsAt = fromZoned(addDays(span.startDate, delta), span.startMin, timeZone).toISOString()
    const endsAt = fromZoned(addDays(span.endDate, delta), span.endMin, timeZone).toISOString()
    void eventActions.reschedule(item.event, startsAt, endsAt)
  }

  const loading = eventsQuery.isPending || tasksQuery.isPending
  const failed = eventsQuery.isError || tasksQuery.isError

  return (
    <div className="space-y-5">
      <PageHeader title="Calendário" description="Compromissos, prazos de tarefas e hábitos com horário, reunidos em um só lugar.">
        <Button onClick={() => openNewEvent(view === 'month' ? today : focus)}>
          <Plus className="size-4" aria-hidden="true" />
          Novo evento
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setFocus(today)}>
            Hoje
          </Button>
          <IconButton label="Anterior" onClick={() => step(-1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </IconButton>
          <IconButton label="Próximo" onClick={() => step(1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </IconButton>
          <h2 aria-live="polite" className="ml-1 font-serif text-xl font-medium capitalize text-text sm:text-2xl">
            {titleFor(view, focus, from, to)}
          </h2>
        </div>
        <Segmented
          label="Visão do calendário"
          value={view}
          onChange={setView}
          options={[
            { value: 'day', label: 'Dia' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mês' },
            { value: 'agenda', label: 'Agenda' },
          ]}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="size-6" label="Carregando calendário…" />
        </div>
      ) : failed ? (
        <Alert>Não foi possível carregar o calendário. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : view === 'month' ? (
        <MonthView
          weeks={monthGrid(focus, wso)} focus={focus} today={today} weekStartsOn={wso} byDay={byDay}
          onOpenItem={openItem} onOpenDay={openDay} onCreate={(date) => openNewEvent(date)} onMoveEvent={moveEvent}
        />
      ) : view === 'agenda' ? (
        <AgendaView from={from} to={to} today={today} byDay={byDay} onOpenItem={openItem} />
      ) : (
        <TimeGridView
          days={view === 'day' ? [focus] : weekDays(focus, wso)} today={today} nowMinutes={nowZoned.minutes} byDay={byDay}
          onOpenItem={openItem} onOpenDay={view === 'week' ? openDay : undefined} onCreateAt={(date, minutes) => openNewEvent(date, minutes)}
        />
      )}

      <EventDialog
        open={eventDialog.open}
        event={eventDialog.event}
        defaults={{ date: eventDialog.date, startMin: eventDialog.startMin }}
        onClose={() => setEventDialog((d) => ({ ...d, open: false }))}
      />
      <TaskDialog open={taskDialog.open} task={taskDialog.task} onClose={() => setTaskDialog((d) => ({ ...d, open: false }))} />
    </div>
  )
}
