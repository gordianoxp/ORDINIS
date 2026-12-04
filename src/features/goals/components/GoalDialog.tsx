import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CategoryPicker, NO_CATEGORY, resolveCategory, type CategoryChoice } from '@/components/shared/CategoryPicker'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { useCategories, useCategoryActions } from '@/features/tasks/hooks/useTasks'
import { useToday } from '@/lib/useToday'
import { useGoalActions } from '../hooks/useGoals'
import { formToGoalPayload, goalFormSchema, goalToForm, type GoalFormValues } from '../schemas/goalSchemas'
import type { Goal } from '../types'

type Props = { open: boolean; goal?: Goal | null; onClose: () => void; onSaved?: (id: string) => void }

export function GoalDialog({ open, goal = null, onClose, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={goal ? 'Editar objetivo' : 'Novo objetivo'} description="Defina onde você quer chegar." size="lg">
      <Form goal={goal} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  )
}

function Form({ goal, onClose, onSaved }: { goal: Goal | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const { today } = useToday()
  const categories = useCategories('goal').data ?? []
  const categoryActions = useCategoryActions()
  const actions = useGoalActions()
  const [category, setCategory] = useState<CategoryChoice>(goal?.category_id ? { ...NO_CATEGORY, choice: goal.category_id } : NO_CATEGORY)
  const [categoryError, setCategoryError] = useState<string>()

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: goalToForm(goal, today),
  })
  const progress = watch('progress')

  const onSubmit = handleSubmit(async (values) => {
    setCategoryError(undefined)
    if (category.choice === 'new' && !category.name.trim()) return setCategoryError('Dê um nome à categoria.')
    const categoryId = await resolveCategory(category, (name, color) => categoryActions.create(name, color, 'goal'))
    if (categoryId === undefined) return
    const id = await actions.save(goal, formToGoalPayload(values, categoryId, goal?.notes ?? ''))
    if (id) {
      onSaved?.(id)
      onClose()
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Nome" error={errors.name?.message}>
        <Input autoFocus autoComplete="off" placeholder="Ex.: Aprender inglês" {...register('name')} />
      </Field>
      <Field label="Descrição" error={errors.description?.message}>
        <Textarea placeholder="Por que esse objetivo importa? (opcional)" {...register('description')} />
      </Field>
      <CategoryPicker categories={categories} value={category} onChange={setCategory} error={categoryError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início" error={errors.startDate?.message}>
          <Input type="date" {...register('startDate')} />
        </Field>
        <Field label="Prazo final" error={errors.dueDate?.message}>
          <Input type="date" {...register('dueDate')} />
        </Field>
      </div>
      <Field label={`Progresso manual: ${Number.isFinite(progress) ? progress : 0}%`} hint="Usado só enquanto o objetivo não tiver etapas nem tarefas vinculadas; depois disso o progresso é calculado automaticamente.">
        <Input type="range" min={0} max={100} step={5} className="h-auto px-0" {...register('progress', { valueAsNumber: true })} />
      </Field>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
        <Button type="submit" loading={isSubmitting}>{goal ? 'Salvar' : 'Criar objetivo'}</Button>
      </div>
    </form>
  )
}
