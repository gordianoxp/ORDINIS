import { useMemo, useState } from 'react'
import { Plus, Target } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ColorDot } from '@/components/ui/ColorDot'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { Segmented } from '@/components/ui/Segmented'
import { Spinner } from '@/components/ui/Spinner'
import { useCategories, useTasks } from '@/features/tasks/hooks/useTasks'
import { deadlineInfo } from '@/lib/deadline'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { GoalDialog } from '../components/GoalDialog'
import { progressFor, useGoals, useMilestones } from '../hooks/useGoals'
import type { GoalStatus } from '../types'

const FILTERS: { value: GoalStatus; label: string }[] = [
  { value: 'active', label: 'Em andamento' },
  { value: 'done', label: 'Concluídos' },
  { value: 'archived', label: 'Arquivados' },
]

export function GoalsPage() {
  usePageTitle('Objetivos')
  const navigate = useNavigate()
  const { today } = useToday()
  const goalsQuery = useGoals()
  const milestones = useMilestones().data ?? []
  const tasks = useTasks().data ?? []
  const categories = useCategories('goal').data ?? []
  const [status, setStatus] = useState<GoalStatus>('active')
  const [dialog, setDialog] = useState(false)

  const goals = useMemo(() => goalsQuery.data ?? [], [goalsQuery.data])
  const shown = goals.filter((g) => g.status === status).sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))

  return (
    <div className="space-y-6">
      <PageHeader title="Objetivos" description="O que você quer alcançar no médio e longo prazo, em etapas claras.">
        <Button onClick={() => setDialog(true)}>
          <Plus className="size-4" aria-hidden="true" />
          Novo objetivo
        </Button>
      </PageHeader>

      <Segmented label="Situação" value={status} onChange={setStatus} options={FILTERS.map((f) => ({ ...f, count: goals.filter((g) => g.status === f.value).length }))} />

      {goalsQuery.isPending ? (
        <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando objetivos…" /></div>
      ) : goalsQuery.isError ? (
        <Alert>Não foi possível carregar os objetivos. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : shown.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl" style={{ backgroundColor: 'color-mix(in srgb, var(--m-goals) 14%, var(--surface))' }}>
            <Target className="size-7" style={{ color: 'var(--m-goals)' }} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl text-text">{status === 'active' ? 'Nenhum objetivo em andamento' : status === 'done' ? 'Nenhum objetivo concluído ainda' : 'Nada arquivado'}</p>
            {status === 'active' && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Aprender um idioma, ler 12 livros, economizar para uma viagem: comece por um e divida em etapas.</p>}
          </div>
          {status === 'active' && <Button onClick={() => setDialog(true)}>Criar o primeiro objetivo</Button>}
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((goal) => {
            const progress = progressFor(goal, milestones, tasks)
            const info = deadlineInfo(goal.due_date, today, goal.status === 'done')
            const category = categories.find((c) => c.id === goal.category_id)
            return (
              <li key={goal.id}>
                <button type="button" onClick={() => navigate(`/objetivos/${goal.id}`)} className="flex h-full w-full items-center gap-4 card-surface rounded-2xl border border-border bg-surface p-5 text-left transition-colors hover:bg-surface-muted/50">
                  <ProgressRing value={progress.percent} size={68} stroke={6} color={moduleColor('goals')} label={`Progresso: ${goal.name}`}>
                    <span className="text-sm font-medium tabular-nums text-text">{progress.percent}%</span>
                  </ProgressRing>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-lg font-medium leading-snug text-text">{goal.name}</span>
                    <span className={cn('mt-1 block text-xs', info.late ? 'font-medium text-danger' : 'text-muted')}>{info.label}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                      {progress.total > 0 && <span>{progress.done} de {progress.total} itens</span>}
                      {category && (
                        <span className="inline-flex items-center gap-1.5">
                          <ColorDot color={category.color} />
                          {category.name}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <GoalDialog open={dialog} onClose={() => setDialog(false)} onSaved={(id) => navigate(`/objetivos/${id}`)} />
    </div>
  )
}
