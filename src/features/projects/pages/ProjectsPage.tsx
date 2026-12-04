import { useMemo, useState } from 'react'
import { Columns3, FolderKanban, LayoutGrid, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { useCategories, useTasks } from '@/features/tasks/hooks/useTasks'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { ProjectCard } from '../components/ProjectCard'
import { ProjectDialog } from '../components/ProjectDialog'
import { projectProgressFor, useProjectActions, useProjects, useStages } from '../hooks/useProjects'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type Project, type ProjectStatus } from '../types'

export function ProjectsPage() {
  usePageTitle('Projetos')
  const navigate = useNavigate()
  const { today } = useToday()
  const projectsQuery = useProjects()
  const stages = useStages().data ?? []
  const tasks = useTasks().data ?? []
  const categories = useCategories('project').data ?? []
  const actions = useProjectActions()
  const [mode, setMode] = useState<'list' | 'kanban'>('list')
  const [categoryId, setCategoryId] = useState('all')
  const [dialog, setDialog] = useState(false)
  const [dragOver, setDragOver] = useState<ProjectStatus | null>(null)

  const projects = useMemo(
    () => (projectsQuery.data ?? []).filter((p) => categoryId === 'all' || (categoryId === 'none' ? !p.category_id : p.category_id === categoryId)),
    [projectsQuery.data, categoryId],
  )

  const card = (p: Project, kanban: boolean) => (
    <ProjectCard
      project={p}
      percent={projectProgressFor(p, stages, tasks).percent}
      today={today}
      category={categories.find((c) => c.id === p.category_id)}
      onOpen={() => navigate(`/projetos/${p.id}`)}
      onMove={kanban ? (status) => void actions.setStatus(p, status) : undefined}
    />
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Projetos" description="Projetos pessoais com etapas, tarefas, anotações e arquivos.">
        <Button onClick={() => setDialog(true)}><Plus className="size-4" aria-hidden="true" />Novo projeto</Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Modo de exibição" value={mode} onChange={setMode} options={[
          { value: 'list', label: (<><LayoutGrid className="size-4" aria-hidden="true" />Lista</>) },
          { value: 'kanban', label: (<><Columns3 className="size-4" aria-hidden="true" />Kanban</>) },
        ]} />
        <Select aria-label="Filtrar por categoria" className="w-auto min-w-44" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="all">Todas as categorias</option>
          <option value="none">Sem categoria</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>

      {projectsQuery.isPending ? (
        <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando projetos…" /></div>
      ) : projectsQuery.isError ? (
        <Alert>Não foi possível carregar os projetos. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : (projectsQuery.data ?? []).length === 0 ? (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl" style={{ backgroundColor: 'color-mix(in srgb, var(--m-projects) 14%, var(--surface))' }}>
            <FolderKanban className="size-7" style={{ color: 'var(--m-projects)' }} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl text-text">Nenhum projeto ainda</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Reforma, viagem, um curso, um livro: reúna etapas, tarefas, anotações e arquivos em um só lugar.</p>
          </div>
          <Button onClick={() => setDialog(true)}>Criar o primeiro projeto</Button>
        </Card>
      ) : mode === 'list' ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => <li key={p.id}>{card(p, false)}</li>)}
        </ul>
      ) : (
        <div className="grid gap-4 lg:grid-cols-4">
          {PROJECT_STATUSES.map((status) => {
            const column = projects.filter((p) => p.status === status)
            return (
              <section
                key={status}
                aria-label={PROJECT_STATUS_LABEL[status]}
                onDragOver={(e) => { e.preventDefault(); setDragOver(status) }}
                onDragLeave={() => setDragOver((c) => (c === status ? null : c))}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(null)
                  const project = projects.find((p) => p.id === e.dataTransfer.getData('text/plain'))
                  if (project && project.status !== status) void actions.setStatus(project, status)
                }}
                className={cn('flex min-h-40 flex-col rounded-xl border border-border bg-surface-muted/50 p-3', dragOver === status && 'border-primary/60 bg-accent-soft')}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <h2 className="font-serif text-base font-medium text-text">{PROJECT_STATUS_LABEL[status]}</h2>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs tabular-nums text-muted">{column.length}</span>
                </header>
                <ul className="flex flex-col gap-3">
                  {column.map((p) => (
                    <li key={p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} className="cursor-grab active:cursor-grabbing">{card(p, true)}</li>
                  ))}
                  {column.length === 0 && <li className="px-1 py-4 text-center text-sm text-muted">Nenhum projeto</li>}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      <ProjectDialog open={dialog} onClose={() => setDialog(false)} onSaved={(id) => navigate(`/projetos/${id}`)} />
    </div>
  )
}
