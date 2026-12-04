import { useState } from 'react'
import { Archive, ArchiveRestore, ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Spinner } from '@/components/ui/Spinner'
import { describeWeekdays } from '@/lib/weekdays'
import { formatNumericDate, startOfMonth } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { AchievementBadges } from '../components/AchievementBadges'
import { EmojiTile } from '../components/StreakCard'
import { StreakCalendar } from '../components/StreakCalendar'
import { StreakDialog } from '../components/StreakDialog'
import { statsOf, useStreakActions, useStreakItems } from '../hooks/useStreaks'

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-surface rounded-xl border border-border bg-surface px-4 py-3">
      <p className="font-serif text-2xl font-medium tabular-nums text-text">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  )
}

export function StreakDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { today, weekStartsOn } = useToday()
  const { items, loading, failed } = useStreakItems()
  const actions = useStreakActions()
  const item = items.find((i) => i.streak.id === id)
  usePageTitle(item?.streak.name ?? 'Constância')

  const [month, setMonth] = useState(startOfMonth(today))
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) return <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando…" /></div>
  if (failed) return <Alert>Não foi possível carregar a constância.</Alert>
  if (!item) {
    return (
      <Card className="max-w-md space-y-3">
        <p className="font-serif text-lg text-text">Constância não encontrada</p>
        <p className="text-sm text-muted">Ela pode ter sido excluída em outro dispositivo.</p>
        <Link to="/constancia" className="text-sm font-medium text-text underline underline-offset-4">Voltar às constâncias</Link>
      </Card>
    )
  }

  const { streak } = item
  const stats = statsOf(item, today)
  const archived = Boolean(streak.archived_at)

  return (
    <div className="space-y-6">
      <Link to="/constancia" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Constâncias
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <EmojiTile emoji={streak.emoji} color={streak.color} className="size-16 text-4xl" />
          <div>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-text">{streak.name}</h1>
            {streak.description && <p className="mt-1 max-w-prose text-muted">{streak.description}</p>}
            {archived && <span className="mt-2 inline-block rounded-full bg-surface-muted px-2.5 py-0.5 text-xs text-muted">Arquivada</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Button>
          <Button variant="secondary" onClick={() => void actions.archive(streak, !archived)}>
            {archived ? <ArchiveRestore className="size-4" aria-hidden="true" /> : <Archive className="size-4" aria-hidden="true" />}
            {archived ? 'Restaurar' : 'Arquivar'}
          </Button>
          <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-4" aria-hidden="true" />
            Excluir
          </Button>
        </div>
      </header>

      <section aria-label="Estatísticas" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Sequência atual" value={`${stats.current} ${stats.current === 1 ? 'dia' : 'dias'}`} />
        <Tile label="Maior sequência" value={`${stats.best} ${stats.best === 1 ? 'dia' : 'dias'}`} />
        <Tile label="Dias concluídos" value={String(stats.totalDone)} />
        <Tile label="Cumprimento" value={stats.percent === null ? '—' : `${stats.percent}%`} />
        <Tile label="Início" value={formatNumericDate(streak.start_date)} />
        <Tile label="Última realização" value={stats.lastDone ? formatNumericDate(stats.lastDone) : '—'} />
        <Tile label={streak.goal_days ? `Meta de ${streak.goal_days} dias` : 'Meta'} value={stats.goalProgress === null ? 'Sem meta' : `${stats.goalProgress}%`} />
        <Tile label="Próxima conquista" value={stats.nextMilestone ? `${stats.nextMilestone} dias` : '—'} />
      </section>

      <Card>
        <StreakCalendar
          month={month}
          today={today}
          start={streak.start_date}
          color={streak.color}
          schedules={item.schedules}
          done={item.checkins}
          weekStartsOn={weekStartsOn}
          onMonthChange={setMonth}
          onToggleDay={(date) => void actions.toggleDay(item, date, today)}
        />
        <p className="mt-3 text-xs text-muted">Toque em um dia para marcar ou desmarcar. Registros de dias passados recalculam a sequência corretamente.</p>
      </Card>

      <section aria-labelledby="conquistas" className="space-y-3">
        <h2 id="conquistas" className="font-serif text-xl font-medium text-text">Conquistas</h2>
        <AchievementBadges best={stats.best} achievements={item.achievements} color={streak.color} emoji={streak.emoji} />
      </section>

      <section aria-labelledby="historico" className="space-y-3">
        <h2 id="historico" className="font-serif text-xl font-medium text-text">Histórico de frequência</h2>
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-border">
            {[...item.schedules].reverse().map((schedule, index) => (
              <li key={schedule.effective_from} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 text-sm">
                <span className="text-text">{describeWeekdays(schedule.frequency, schedule.weekdays)}</span>
                <span className="text-muted">
                  {index === 0 ? 'vigente desde' : 'de'} {formatNumericDate(schedule.effective_from)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <StreakDialog open={editing} item={item} onClose={() => setEditing(false)} />

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Excluir constância?">
        <p className="text-sm text-text">
          <strong>{streak.emoji} {streak.name}</strong> será excluída <strong>definitivamente</strong>, junto com {stats.totalDone}{' '}
          {stats.totalDone === 1 ? 'registro' : 'registros'}, o histórico de frequência e as conquistas. Isso não pode ser desfeito.
        </p>
        <p className="mt-2 text-sm text-muted">Se você só quer pausar, use “Arquivar”: todo o histórico é preservado.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={busy}>Cancelar</Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              const ok = await actions.remove(streak)
              setBusy(false)
              if (ok) navigate('/constancia', { replace: true })
            }}
          >
            Excluir definitivamente
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
