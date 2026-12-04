import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { RecurrenceField } from '@/components/shared/RecurrenceField'
import { Button } from '@/components/ui/Button'
import { ColorPicker } from '@/components/ui/ColorDot'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { REMINDER_OPTIONS } from '@/features/reminders/options'
import { useGoals } from '@/features/goals/hooks/useGoals'
import { useProjects } from '@/features/projects/hooks/useProjects'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { formToPayload, taskFormSchema, taskToForm, type TaskFormValues } from '../schemas/taskSchemas'
import { useCategories, useCategoryActions, useTags, useTaskActions, useTaskTags } from '../hooks/useTasks'
import { PRIORITY_LABEL, STATUS_LABEL, STATUSES, type Task } from '../types'
import { TagInput } from './TagInput'

type Props = {
  open: boolean
  task?: Task | null
  /** Valores iniciais ao criar (ex.: prazo = hoje). */
  defaults?: Partial<TaskFormValues>
  onClose: () => void
  /** chamado depois de salvar (ex.: registrar no histórico do projeto) */
  onSaved?: (task: Task) => void
}

export function TaskDialog({ open, task = null, defaults, onClose, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={task ? 'Editar tarefa' : 'Nova tarefa'} size="lg">
      <TaskForm task={task} defaults={defaults} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  )
}

function TaskForm({ task, defaults, onClose, onSaved }: { task: Task | null; defaults?: Partial<TaskFormValues>; onClose: () => void; onSaved?: (task: Task) => void }) {
  const { data: profile } = useProfile()
  const categories = useCategories()
  const tags = useTags()
  const links = useTaskTags()
  const actions = useTaskActions()
  const categoryActions = useCategoryActions()
  const goals = useGoals()
  const projects = useProjects()

  const tagNames = useMemo(() => {
    if (!task) return []
    const ids = new Set((links.data ?? []).filter((l) => l.task_id === task.id).map((l) => l.tag_id))
    return (tags.data ?? []).filter((t) => ids.has(t.id)).map((t) => t.name)
  }, [task, links.data, tags.data])

  // Ao editar, espera carregar as etiquetas atuais para não apagá-las sem querer
  if (task && (links.isPending || tags.isPending)) {
    return (
      <div className="flex justify-center py-10">
        <Spinner className="size-6" label="Carregando tarefa…" />
      </div>
    )
  }

  return (
    <TaskFormBody
      task={task}
      initial={taskToForm(task, tagNames, defaults)}
      categories={categories.data ?? []}
      tagSuggestions={(tags.data ?? []).map((t) => t.name)}
      weekStartsOn={profile?.week_starts_on ?? 0}
      actions={actions}
      createCategory={categoryActions.create}
      goals={(goals.data ?? []).filter((g) => g.status === 'active' || g.id === task?.goal_id)}
      projects={(projects.data ?? []).filter((p) => p.status !== 'done' || p.id === task?.project_id)}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}

type BodyProps = {
  task: Task | null
  initial: TaskFormValues
  categories: { id: string; name: string }[]
  tagSuggestions: string[]
  weekStartsOn: 0 | 1
  actions: ReturnType<typeof useTaskActions>
  createCategory: ReturnType<typeof useCategoryActions>['create']
  goals: { id: string; name: string }[]
  projects: { id: string; name: string }[]
  onClose: () => void
  onSaved?: (task: Task) => void
}

function TaskFormBody({ task, initial, categories, tagSuggestions, weekStartsOn, actions, createCategory, goals, projects, onClose, onSaved }: BodyProps) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({ resolver: zodResolver(taskFormSchema), defaultValues: initial })

  const categoryId = watch('categoryId')
  const dueTime = watch('dueTime')

  const onSubmit = handleSubmit(async (values) => {
    let resolvedCategory: string | null = values.categoryId === 'none' ? null : values.categoryId
    if (values.categoryId === 'new') {
      const created = await createCategory(values.newCategoryName, values.newCategoryColor)
      if (!created) return
      resolvedCategory = created.id
    }
    const tagIds = await actions.resolveTags(values.tags)
    if (!tagIds) return
    const saved = await actions.save({ task, payload: formToPayload(values, resolvedCategory, task), tagIds })
    if (saved) {
      onSaved?.(saved)
      onClose()
    }
  })

  async function onDelete() {
    if (!task) return
    const removed = await actions.remove(task)
    if (removed) onClose()
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Título" error={errors.title?.message}>
        <Input autoFocus autoComplete="off" placeholder="O que precisa ser feito?" {...register('title')} />
      </Field>

      <Field label="Descrição" error={errors.description?.message}>
        <Textarea placeholder="Detalhes, links, observações…" {...register('description')} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prazo" error={errors.dueDate?.message}>
          <Input type="date" {...register('dueDate')} />
        </Field>
        <Field label="Hora" error={errors.dueTime?.message}>
          <Input type="time" {...register('dueTime')} />
        </Field>
        <Field label="Prioridade">
          <Select {...register('priority')}>
            {(['high', 'medium', 'low'] as const).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </Select>
        </Field>
        {task ? (
          <Field label="Situação">
            <Select {...register('status')}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field
            label="Lembrete"
            error={errors.reminder?.message}
            hint={!dueTime ? 'Defina a hora do prazo para ativar.' : undefined}
          >
            <Select disabled={!dueTime} {...register('reminder')}>
              {REMINDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      {task && (
        <Field
          label="Lembrete"
          error={errors.reminder?.message}
          hint={!dueTime ? 'Defina a hora do prazo para ativar.' : 'Os lembretes aparecem enquanto o Ordinis estiver aberto.'}
        >
          <Select disabled={!dueTime} {...register('reminder')}>
            {REMINDER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field label="Categoria">
        <Select {...register('categoryId')}>
          <option value="none">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="new">+ Nova categoria…</option>
        </Select>
      </Field>

      {categoryId === 'new' && (
        <div className="space-y-3 rounded-lg bg-surface-muted/60 p-3">
          <Field label="Nome da nova categoria" error={errors.newCategoryName?.message}>
            <Input autoComplete="off" {...register('newCategoryName')} />
          </Field>
          <Controller
            control={control}
            name="newCategoryColor"
            render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
          />
        </div>
      )}

      {(goals.length > 0 || projects.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Objetivo">
            <Select {...register('goalId')}>
              <option value="none">Nenhum</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Projeto">
            <Select {...register('projectId')}>
              <option value="none">Nenhum</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      <div>
        <label htmlFor="task-tags" className="mb-1.5 block text-sm font-medium text-text">
          Etiquetas
        </label>
        <Controller
          control={control}
          name="tags"
          render={({ field }) => <TagInput id="task-tags" aria-describedby="task-tags-hint" value={field.value} onChange={field.onChange} suggestions={tagSuggestions} />}
        />
        <p id="task-tags-hint" className="mt-1.5 text-xs text-muted">
          Palavras-chave para encontrar a tarefa depois.
        </p>
      </div>

      <Controller
        control={control}
        name="recurrence"
        render={({ field }) => (
          <RecurrenceField
            value={field.value}
            onChange={field.onChange}
            weekStartsOn={weekStartsOn}
            freqError={errors.recurrence?.freq?.message}
            intervalError={errors.recurrence?.interval?.message}
            untilError={errors.recurrence?.until?.message}
          />
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        {task ? (
          <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={onDelete} disabled={isSubmitting}>
            Excluir
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {task ? 'Salvar' : 'Criar tarefa'}
          </Button>
        </div>
      </div>
    </form>
  )
}
