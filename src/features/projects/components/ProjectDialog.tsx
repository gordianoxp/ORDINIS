import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CategoryPicker, NO_CATEGORY, resolveCategory, type CategoryChoice } from '@/components/shared/CategoryPicker'
import { useToast } from '@/components/shared/Toast'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useCategories, useCategoryActions } from '@/features/tasks/hooks/useTasks'
import { useToday } from '@/lib/useToday'
import { useProjectActions } from '../hooks/useProjects'
import { formToProjectPayload, projectFormSchema, projectToForm, type ProjectFormValues } from '../schemas/projectSchemas'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type Project } from '../types'

type Props = { open: boolean; project?: Project | null; onClose: () => void; onSaved?: (id: string) => void }

export function ProjectDialog({ open, project = null, onClose, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={project ? 'Editar projeto' : 'Novo projeto'} size="lg">
      <Form project={project} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  )
}

function Form({ project, onClose, onSaved }: { project: Project | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const { today } = useToday()
  const { toast } = useToast()
  const categories = useCategories('project').data ?? []
  const categoryActions = useCategoryActions()
  const actions = useProjectActions()
  const [category, setCategory] = useState<CategoryChoice>(project?.category_id ? { ...NO_CATEGORY, choice: project.category_id } : NO_CATEGORY)
  const [categoryError, setCategoryError] = useState<string>()
  const [cover, setCover] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: projectToForm(project, today),
  })

  const onSubmit = handleSubmit(async (values) => {
    setCategoryError(undefined)
    if (category.choice === 'new' && !category.name.trim()) return setCategoryError('Dê um nome à categoria.')
    const categoryId = await resolveCategory(category, (name, color) => categoryActions.create(name, color, 'project'))
    if (categoryId === undefined) return
    const id = await actions.save(project, formToProjectPayload(values, categoryId))
    if (!id) return
    if (cover) await actions.uploadCover({ id, cover_path: project?.cover_path ?? null }, cover)
    onSaved?.(id)
    onClose()
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Nome" error={errors.name?.message}>
        <Input autoFocus autoComplete="off" placeholder="Ex.: Reforma da sala" {...register('name')} />
      </Field>
      <Field label="Descrição" error={errors.description?.message}>
        <Textarea placeholder="Opcional" {...register('description')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Situação">
          <Select {...register('status')}>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABEL[s]}</option>)}
          </Select>
        </Field>
        <div />
        <Field label="Início" error={errors.startDate?.message}><Input type="date" {...register('startDate')} /></Field>
        <Field label="Prazo" error={errors.dueDate?.message}><Input type="date" {...register('dueDate')} /></Field>
      </div>
      <CategoryPicker categories={categories} value={category} onChange={setCategory} error={categoryError} />
      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Imagem de capa (opcional)</p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
              toast('Escolha uma imagem de até 5 MB.', 'error')
              return
            }
            setCover(file)
          }}
        />
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <ImagePlus className="size-4" aria-hidden="true" />
          {cover ? cover.name : project?.cover_path ? 'Trocar capa' : 'Escolher imagem'}
        </Button>
      </div>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
        <Button type="submit" loading={isSubmitting}>{project ? 'Salvar' : 'Criar projeto'}</Button>
      </div>
    </form>
  )
}
