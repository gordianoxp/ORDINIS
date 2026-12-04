import { useEffect, useState } from 'react'
import { Archive, ArrowLeft, Check, Pencil, Plus, RotateCcw, Trash2, Unlink, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { CheckButton } from '@/components/ui/CheckButton'
import { ColorDot } from '@/components/ui/ColorDot'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { useHabits } from '@/features/habits/hooks/useHabits'
import { TaskDialog } from '@/features/tasks/components/TaskDialog'
import { useCategories, useTaskActions, useTasks } from '@/features/tasks/hooks/useTasks'
import { dueLabel } from '@/features/tasks/lib/taskFormat'
import type { Task } from '@/features/tasks/types'
import { deadlineInfo } from '@/lib/deadline'
import { formatNumericDate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { GoalDialog } from '../components/GoalDialog'
import { progressFor, useGoalActions, useGoalParts, useGoals, useMilestones } from '../hooks/useGoals'

export function GoalDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { today } = useToday()
  const goals = useGoals()
  const milestonesQuery = useMilestones()
  const tasksQuery = useTasks()
  const habitsQuery = useHabits()
  const categories = useCategories('goal').data ?? []
  const actions = useGoalActions()
  const taskActions = useTaskActions()

  const goal = goals.data?.find((g) => g.id === id)
  usePageTitle(goal?.name ?? 'Objetivo')
  const allTasks = tasksQuery.data ?? []
  const allHabits = habitsQuery.data ?? []
  const parts = useGoalParts(id, milestonesQuery.data ?? [], allTasks, allHabits)

  const [editing, setEditing] = useState(false)
  const [taskDialog, setTaskDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })
  const [newMilestone, setNewMilestone] = useState('')
  const [notes, setNotes] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => setNotes(goal?.notes ?? ''), [goal?.id, goal?.notes])

  if (goals.isPending) return <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando…" /></div>
  if (goals.isError) return <Alert>Não foi possível carregar o objetivo.</Alert>
  if (!goal) {
    return (
      <Card className="max-w-md space-y-3">
        <p className="font-serif text-lg text-text">Objetivo não encontrado</p>
        <Link to="/objetivos" className="text-sm font-medium text-text underline underline-offset-4">Voltar aos objetivos</Link>
      </Card>
    )
  }

  const progress = progressFor(goal, milestonesQuery.data ?? [], allTasks)
  const info = deadlineInfo(goal.due_date, today, goal.status === 'done')
  const category = categories.find((c) => c.id === goal.category_id)
  const linkableTasks = allTasks.filter((t) => t.goal_id !== goal.id && t.status !== 'done')
  const linkableHabits = allHabits.filter((h) => h.goal_id !== goal.id && !h.archived_at)

  return (
    <div className="space-y-6">
      <Link to="/objetivos" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Objetivos
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-5">
          <ProgressRing value={progress.percent} size={88} stroke={7} color={moduleColor('goals')} label={`Progresso: ${goal.name}`}>
            <span className="font-serif text-xl font-medium tabular-nums text-text">{progress.percent}%</span>
          </ProgressRing>
          <div>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-text">{goal.name}</h1>
            {goal.description && <p className="mt-1 max-w-prose text-muted">{goal.description}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className={cn(info.late && 'font-medium text-danger')}>{info.label}</span>
              {goal.start_date && <span>Início: {formatNumericDate(goal.start_date)}</span>}
              {goal.due_date && <span>Prazo: {formatNumericDate(goal.due_date)}</span>}
              {category && <span className="inline-flex items-center gap-1.5"><ColorDot color={category.color} />{category.name}</span>}
              {goal.status !== 'active' && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">{goal.status === 'done' ? 'Concluído' : 'Arquivado'}</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden="true" />Editar</Button>
          {goal.status === 'active' ? (
            <>
              <Button onClick={() => void actions.setStatus(goal, 'done')}><Check className="size-4" aria-hidden="true" />Concluir</Button>
              <Button variant="secondary" onClick={() => void actions.setStatus(goal, 'archived')}><Archive className="size-4" aria-hidden="true" />Arquivar</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => void actions.setStatus(goal, 'active')}><RotateCcw className="size-4" aria-hidden="true" />Reabrir</Button>
          )}
          {confirmDelete ? (
            <Button variant="danger" onClick={async () => { if (await actions.remove(goal)) navigate('/objetivos', { replace: true }) }}>Confirmar exclusão</Button>
          ) : (
            <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button>
          )}
        </div>
      </header>

      <section aria-labelledby="etapas" className="space-y-3">
        <h2 id="etapas" className="font-serif text-xl font-medium text-text">Etapas intermediárias</h2>
        <Card className="p-3 sm:p-4">
          {parts.milestones.length === 0 && <p className="px-2 py-2 text-sm text-muted">Divida o objetivo em etapas menores para acompanhar o avanço.</p>}
          <ul>
            {parts.milestones.map((m) => (
              <li key={m.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted/60">
                <CheckButton checked={m.done} onChange={() => void actions.toggleMilestone(m)} label={m.done ? `Reabrir etapa: ${m.title}` : `Concluir etapa: ${m.title}`} color={moduleColor('goals')} className="mt-0" />
                <span className={cn('flex-1 text-text', m.done && 'text-muted line-through')}>{m.title}</span>
                <IconButton label={`Remover etapa ${m.title}`} className="size-8 opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => void actions.removeMilestone(m.id)}>
                  <X className="size-4" aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
          <form
            className="mt-2 flex gap-2 px-2"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!newMilestone.trim()) return
              await actions.addMilestone(goal.id, newMilestone, parts.milestones.length)
              setNewMilestone('')
            }}
          >
            <Input aria-label="Nova etapa" placeholder="Adicionar etapa…" value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)} maxLength={200} />
            <Button type="submit" variant="secondary" disabled={!newMilestone.trim()}><Plus className="size-4" aria-hidden="true" />Adicionar</Button>
          </form>
        </Card>
      </section>

      <section aria-labelledby="tarefas" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="tarefas" className="font-serif text-xl font-medium text-text">Tarefas vinculadas</h2>
          <Button variant="secondary" onClick={() => setTaskDialog({ open: true, task: null })}><Plus className="size-4" aria-hidden="true" />Nova tarefa</Button>
        </div>
        <Card className="p-3 sm:p-4">
          {parts.tasks.length === 0 && <p className="px-2 py-2 text-sm text-muted">Nenhuma tarefa vinculada ainda.</p>}
          <ul>
            {parts.tasks.map((t) => (
              <li key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted/60">
                <CheckButton checked={t.status === 'done'} onChange={(done) => void taskActions.setStatus(t, done ? 'done' : 'todo')} label={`Alternar conclusão: ${t.title}`} color={moduleColor('tasks')} className="mt-0" />
                <button type="button" onClick={() => setTaskDialog({ open: true, task: t })} className="min-w-0 flex-1 rounded text-left">
                  <span className={cn('block text-text', t.status === 'done' && 'text-muted line-through')}>{t.title}</span>
                  {t.due_date && <span className="text-xs text-muted">{dueLabel(t.due_date, today)}</span>}
                </button>
                <IconButton label={`Desvincular tarefa ${t.title}`} className="size-8" onClick={() => void actions.linkTask(t, null)}>
                  <Unlink className="size-4" aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
          {linkableTasks.length > 0 && (
            <div className="mt-2 px-2">
              <Select aria-label="Vincular tarefa existente" value="" onChange={(e) => { const t = linkableTasks.find((x) => x.id === e.target.value); if (t) void actions.linkTask(t, goal.id) }}>
                <option value="">Vincular uma tarefa existente…</option>
                {linkableTasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </Select>
            </div>
          )}
        </Card>
      </section>

      <section aria-labelledby="habitos" className="space-y-3">
        <h2 id="habitos" className="font-serif text-xl font-medium text-text">Hábitos vinculados</h2>
        <Card className="p-3 sm:p-4">
          {parts.habits.length === 0 && <p className="px-2 py-2 text-sm text-muted">Vincule hábitos que ajudam a alcançar este objetivo.</p>}
          <ul>
            {parts.habits.map((h) => (
              <li key={h.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                <span className="flex-1 text-text">{h.name}</span>
                <IconButton label={`Desvincular hábito ${h.name}`} className="size-8" onClick={() => void actions.linkHabit(h, null)}>
                  <Unlink className="size-4" aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
          {linkableHabits.length > 0 && (
            <div className="mt-2 px-2">
              <Select aria-label="Vincular hábito existente" value="" onChange={(e) => { const h = linkableHabits.find((x) => x.id === e.target.value); if (h) void actions.linkHabit(h, goal.id) }}>
                <option value="">Vincular um hábito existente…</option>
                {linkableHabits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </Select>
            </div>
          )}
        </Card>
      </section>

      <section aria-labelledby="obs" className="space-y-3">
        <h2 id="obs" className="font-serif text-xl font-medium text-text">Observações</h2>
        <Textarea
          rows={5}
          aria-label="Observações do objetivo"
          placeholder="Anotações livres sobre o objetivo. Salvam ao sair do campo."
          value={notes}
          maxLength={10000}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => { if (notes !== goal.notes) void actions.saveNotes(goal, notes) }}
        />
      </section>

      <GoalDialog open={editing} goal={goal} onClose={() => setEditing(false)} />
      <TaskDialog open={taskDialog.open} task={taskDialog.task} defaults={taskDialog.task ? undefined : { goalId: goal.id }} onClose={() => setTaskDialog((d) => ({ ...d, open: false }))} />
    </div>
  )
}
