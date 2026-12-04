import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyArt } from '@/components/ui/EmptyArt'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { addDays } from '@/lib/dates'
import { todayIn } from '@/lib/zoned'
import { usePageTitle } from '@/lib/usePageTitle'
import { useNow } from '@/lib/useNow'
import { HabitCard } from '../components/HabitCard'
import { HabitDetailDialog } from '../components/HabitDetailDialog'
import { HabitDialog } from '../components/HabitDialog'
import { useHabitActions, useHabitLogs, useHabits } from '../hooks/useHabits'
import { appearsToday, buildLogMaps, isActive, isDoneValue } from '../lib/habitStats'
import type { Habit } from '../types'

const byTime = (a: Habit, b: Habit) => (a.time_of_day ?? '99:99').localeCompare(b.time_of_day ?? '99:99') || a.name.localeCompare(b.name, 'pt-BR')

export function HabitsPage() {
  usePageTitle('Hábitos')
  const { data: profile } = useProfile()
  const wso = profile?.week_starts_on ?? 0
  const today = todayIn(safeTimezone(profile?.timezone), useNow())

  const habitsQuery = useHabits()
  const logsQuery = useHabitLogs(addDays(today, -35), today)
  const actions = useHabitActions()

  const [editor, setEditor] = useState<{ open: boolean; habit: Habit | null }>({ open: false, habit: null })
  const [detail, setDetail] = useState<Habit | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  const habits = useMemo(() => habitsQuery.data ?? [], [habitsQuery.data])
  const logMaps = useMemo(() => buildLogMaps(logsQuery.data ?? []), [logsQuery.data])
  const logsOf = (habit: Habit) => logMaps.get(habit.id) ?? new Map<string, number>()

  const active = habits.filter(isActive)
  const todays = active.filter((h) => appearsToday(h, today)).sort(byTime)
  const others = active.filter((h) => !appearsToday(h, today)).sort(byTime)
  const archived = habits.filter((h) => h.archived_at).sort(byTime)

  const doneToday = todays.filter((h) => isDoneValue(h, logsOf(h).get(today) ?? 0)).length
  const percent = todays.length ? (doneToday / todays.length) * 100 : 0

  const card = (habit: Habit) => (
    <HabitCard
      key={habit.id}
      habit={habit}
      logs={logsOf(habit)}
      today={today}
      weekStartsOn={wso}
      onSetLog={(value) => void actions.setLog(habit.id, today, value)}
      onOpen={() => setDetail(habit)}
    />
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Hábitos" description="Acompanhe a sua rotina com constância e leveza, sem pressão.">
        <Button onClick={() => setEditor({ open: true, habit: null })}>
          <Plus className="size-4" aria-hidden="true" />
          Novo hábito
        </Button>
      </PageHeader>

      {habitsQuery.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6" label="Carregando hábitos…" />
        </div>
      ) : habitsQuery.isError ? (
        <Alert>Não foi possível carregar os hábitos. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : active.length === 0 && archived.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <EmptyArt kind="habits" />
          <div>
            <p className="font-serif text-lg text-text">Comece com um hábito pequeno</p>
            <p className="mt-1 max-w-sm text-sm text-muted">Beber água, ler algumas páginas, caminhar: escolha algo simples e registre a cada dia.</p>
          </div>
          <Button onClick={() => setEditor({ open: true, habit: null })}>Criar o primeiro hábito</Button>
        </Card>
      ) : (
        <>
          {todays.length > 0 && (
            <Card className="flex items-center gap-5">
              <ProgressRing value={percent} size={72} stroke={7} color="var(--m-habits)" label="Hábitos concluídos hoje">
                <span className="text-sm font-medium tabular-nums text-text">{Math.round(percent)}%</span>
              </ProgressRing>
              <div>
                <p className="font-serif text-xl text-text">
                  {doneToday} de {todays.length} {todays.length === 1 ? 'hábito' : 'hábitos'} hoje
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {doneToday === todays.length ? 'Tudo registrado por hoje. Bom trabalho!' : 'Um passo de cada vez.'}
                </p>
              </div>
            </Card>
          )}

          {todays.length > 0 && (
            <section aria-labelledby="hoje" className="space-y-3">
              <h2 id="hoje" className="font-serif text-xl font-medium text-text">Hoje</h2>
              <ul className="space-y-3">{todays.map(card)}</ul>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="outros" className="space-y-3">
              <h2 id="outros" className="font-serif text-xl font-medium text-text">Em outros dias</h2>
              <ul className="space-y-3">{others.map(card)}</ul>
            </section>
          )}

          {archived.length > 0 && (
            <section aria-labelledby="arquivados" className="space-y-3">
              <h2 id="arquivados" className="font-serif text-xl font-medium text-text">
                <button type="button" aria-expanded={showArchived} onClick={() => setShowArchived((v) => !v)} className="rounded underline-offset-4 hover:underline">
                  Arquivados ({archived.length})
                </button>
              </h2>
              {showArchived && (
                <ul className="space-y-3 opacity-80">
                  {archived.map((habit) => (
                    <li key={habit.id} className="flex items-center justify-between card-surface rounded-xl border border-border bg-surface px-4 py-3">
                      <button type="button" onClick={() => setDetail(habit)} className="rounded text-left text-sm text-text">
                        {habit.name}
                      </button>
                      <Button variant="ghost" onClick={() => void actions.archive(habit, false)}>
                        Reativar
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      <HabitDialog open={editor.open} habit={editor.habit} onClose={() => setEditor((e) => ({ ...e, open: false }))} />
      <HabitDetailDialog
        habit={detail}
        onClose={() => setDetail(null)}
        onEdit={(habit) => {
          setDetail(null)
          setEditor({ open: true, habit })
        }}
      />
    </div>
  )
}
