import { useRef, useState } from 'react'
import { ArrowLeft, Download, FileText, ImagePlus, Pencil, Plus, Trash2, Unlink, Upload, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useToast } from '@/components/shared/Toast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { CheckButton } from '@/components/ui/CheckButton'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { TaskDialog } from '@/features/tasks/components/TaskDialog'
import { useTaskActions, useTasks } from '@/features/tasks/hooks/useTasks'
import { dueLabel } from '@/features/tasks/lib/taskFormat'
import type { Task } from '@/features/tasks/types'
import { deadlineInfo } from '@/lib/deadline'
import { formatNumericDate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { ProjectDialog } from '../components/ProjectDialog'
import {
  projectProgressFor, useProjectActions, useProjectActivity, useProjectFiles, useProjectNotes, useProjects, useSignedUrl, useStages,
} from '../hooks/useProjects'
import { signedUrl } from '../services/projectsService'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type ProjectNote, type ProjectStatus } from '../types'

type Tab = 'tasks' | 'stages' | 'notes' | 'files' | 'history'

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
const formatWhen = (iso: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

export function ProjectDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { today } = useToday()
  const projects = useProjects()
  const stagesQuery = useStages()
  const tasksQuery = useTasks()
  const notes = useProjectNotes(id)
  const files = useProjectFiles(id)
  const activity = useProjectActivity(id)
  const actions = useProjectActions()
  const taskActions = useTaskActions()

  const project = projects.data?.find((p) => p.id === id)
  const { data: coverUrl } = useSignedUrl(project?.cover_path)
  usePageTitle(project?.name ?? 'Projeto')

  const [tab, setTab] = useState<Tab>('tasks')
  const [editing, setEditing] = useState(false)
  const [taskDialog, setTaskDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })
  const [noteDialog, setNoteDialog] = useState<{ open: boolean; note: ProjectNote | null }>({ open: false, note: null })
  const [stageTitle, setStageTitle] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const coverRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  if (projects.isPending) return <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando…" /></div>
  if (projects.isError) return <Alert>Não foi possível carregar o projeto.</Alert>
  if (!project) {
    return (
      <Card className="max-w-md space-y-3">
        <p className="font-serif text-lg text-text">Projeto não encontrado</p>
        <Link to="/projetos" className="text-sm font-medium text-text underline underline-offset-4">Voltar aos projetos</Link>
      </Card>
    )
  }

  const allTasks = tasksQuery.data ?? []
  const projectTasks = allTasks.filter((t) => t.project_id === project.id)
  const linkable = allTasks.filter((t) => t.project_id !== project.id && t.status !== 'done')
  const stages = (stagesQuery.data ?? []).filter((s) => s.project_id === project.id)
  const progress = projectProgressFor(project, stagesQuery.data ?? [], allTasks)
  const info = deadlineInfo(project.due_date, today, project.status === 'done')

  async function upload(list: FileList | null) {
    const file = list?.[0]
    if (!file) return
    setUploading(true)
    await actions.uploadFile(project!.id, file)
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function download(path: string) {
    try {
      window.open(await signedUrl(path), '_blank', 'noopener')
    } catch {
      toast('Não foi possível abrir o arquivo.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/projetos" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Projetos
      </Link>

      <div className="overflow-hidden card-surface rounded-2xl border border-border bg-surface">
        {coverUrl && <img src={coverUrl} alt="" className="h-40 w-full object-cover sm:h-52" />}
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-3xl font-medium tracking-tight text-text">{project.name}</h1>
              {project.description && <p className="mt-1 max-w-prose text-muted">{project.description}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted">
                <span className={cn(info.late && 'font-medium text-danger')}>{info.label}</span>
                {project.start_date && <span>Início: {formatNumericDate(project.start_date)}</span>}
                {project.due_date && <span>Prazo: {formatNumericDate(project.due_date)}</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select aria-label="Situação do projeto" className="w-auto" value={project.status} onChange={(e) => void actions.setStatus(project, e.target.value as ProjectStatus)}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABEL[s]}</option>)}
              </Select>
              <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden="true" />Editar</Button>
              <input ref={coverRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { const f = e.target.files?.[0]; if (f) void actions.uploadCover(project, f); e.target.value = '' }} />
              <Button variant="secondary" onClick={() => coverRef.current?.click()}><ImagePlus className="size-4" aria-hidden="true" />{project.cover_path ? 'Trocar capa' : 'Capa'}</Button>
              {project.cover_path && <Button variant="ghost" onClick={() => void actions.removeCover(project)}>Remover capa</Button>}
              {confirmDelete ? (
                <Button variant="danger" onClick={async () => { if (await actions.remove(project)) navigate('/projetos', { replace: true }) }}>Confirmar exclusão</Button>
              ) : (
                <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button>
              )}
            </div>
          </div>
          <div>
            <div role="progressbar" aria-label="Progresso do projeto" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="h-2 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress.percent}%`, backgroundColor: moduleColor('projects') }} />
            </div>
            <p className="mt-1.5 text-sm text-muted">{progress.percent}% · {progress.done} de {progress.total} itens (etapas e tarefas)</p>
          </div>
        </div>
      </div>

      <Segmented label="Seções do projeto" value={tab} onChange={setTab} options={[
        { value: 'tasks', label: 'Tarefas', count: projectTasks.length },
        { value: 'stages', label: 'Etapas', count: stages.length },
        { value: 'notes', label: 'Anotações', count: notes.data?.length },
        { value: 'files', label: 'Arquivos', count: files.data?.length },
        { value: 'history', label: 'Histórico' },
      ]} />

      {tab === 'tasks' && (
        <Card className="space-y-3 p-3 sm:p-4">
          <div className="flex justify-end px-2">
            <Button variant="secondary" onClick={() => setTaskDialog({ open: true, task: null })}><Plus className="size-4" aria-hidden="true" />Nova tarefa</Button>
          </div>
          {projectTasks.length === 0 && <p className="px-2 text-sm text-muted">Nenhuma tarefa neste projeto. As tarefas também aparecem na lista geral de Tarefas.</p>}
          <ul>
            {projectTasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted/60">
                <CheckButton checked={t.status === 'done'} onChange={(d) => void taskActions.setStatus(t, d ? 'done' : 'todo')} label={`Alternar conclusão: ${t.title}`} color={moduleColor('tasks')} className="mt-0" />
                <button type="button" onClick={() => setTaskDialog({ open: true, task: t })} className="min-w-0 flex-1 rounded text-left">
                  <span className={cn('block text-text', t.status === 'done' && 'text-muted line-through')}>{t.title}</span>
                  {t.due_date && <span className="text-xs text-muted">{dueLabel(t.due_date, today)}</span>}
                </button>
                <IconButton label={`Desvincular tarefa ${t.title}`} className="size-8" onClick={() => void taskActions.save({ task: t, payload: { title: t.title, description: t.description, status: t.status, priority: t.priority, due_date: t.due_date, due_time: t.due_time, category_id: t.category_id, recurrence: t.recurrence, reminder_offset_minutes: t.reminder_offset_minutes, goal_id: t.goal_id, project_id: null, completed_at: t.completed_at }, tagIds: taskActions.tagIdsOf(t.id) })}>
                  <Unlink className="size-4" aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
          {linkable.length > 0 && (
            <div className="px-2">
              <Select aria-label="Vincular tarefa existente" value="" onChange={(e) => {
                const t = linkable.find((x) => x.id === e.target.value)
                if (t) void taskActions.save({ task: t, payload: { title: t.title, description: t.description, status: t.status, priority: t.priority, due_date: t.due_date, due_time: t.due_time, category_id: t.category_id, recurrence: t.recurrence, reminder_offset_minutes: t.reminder_offset_minutes, goal_id: t.goal_id, project_id: project.id, completed_at: t.completed_at }, tagIds: taskActions.tagIdsOf(t.id) }).then(() => actions.log(project.id, `Tarefa vinculada: ${t.title}`))
              }}>
                <option value="">Vincular uma tarefa existente…</option>
                {linkable.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </Select>
            </div>
          )}
        </Card>
      )}

      {tab === 'stages' && (
        <Card className="p-3 sm:p-4">
          {stages.length === 0 && <p className="px-2 py-2 text-sm text-muted">Quebre o projeto em etapas (ex.: Planejar, Comprar materiais, Executar).</p>}
          <ul>
            {stages.map((s) => (
              <li key={s.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted/60">
                <CheckButton checked={s.done} onChange={() => void actions.toggleStage(s)} label={s.done ? `Reabrir etapa: ${s.title}` : `Concluir etapa: ${s.title}`} color={moduleColor('projects')} className="mt-0" />
                <span className={cn('flex-1 text-text', s.done && 'text-muted line-through')}>{s.title}</span>
                <IconButton label={`Remover etapa ${s.title}`} className="size-8 opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => void actions.removeStage(s)}><X className="size-4" aria-hidden="true" /></IconButton>
              </li>
            ))}
          </ul>
          <form className="mt-2 flex gap-2 px-2" onSubmit={async (e) => { e.preventDefault(); if (!stageTitle.trim()) return; await actions.addStage(project.id, stageTitle, stages.length); setStageTitle('') }}>
            <Input aria-label="Nova etapa" placeholder="Adicionar etapa…" maxLength={200} value={stageTitle} onChange={(e) => setStageTitle(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={!stageTitle.trim()}><Plus className="size-4" aria-hidden="true" />Adicionar</Button>
          </form>
        </Card>
      )}

      {tab === 'notes' && (
        <div className="space-y-3">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => setNoteDialog({ open: true, note: null })}><Plus className="size-4" aria-hidden="true" />Nova anotação</Button></div>
          {(notes.data ?? []).length === 0 && <Card><p className="text-sm text-muted">Nenhuma anotação ainda.</p></Card>}
          <ul className="grid gap-3 md:grid-cols-2">
            {(notes.data ?? []).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => setNoteDialog({ open: true, note: n })} className="block h-full w-full card-surface rounded-xl border border-border bg-surface p-4 text-left hover:bg-surface-muted/50">
                  <span className="block font-serif text-lg text-text">{n.title || 'Sem título'}</span>
                  <span className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-muted">{n.body}</span>
                  <span className="mt-2 block text-xs text-muted">{formatWhen(n.updated_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'files' && (
        <Card className="space-y-3 p-3 sm:p-4">
          <div className="flex justify-end px-2">
            <input ref={fileRef} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void upload(e.target.files)} />
            <Button variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()}><Upload className="size-4" aria-hidden="true" />Anexar arquivo</Button>
          </div>
          {(files.data ?? []).length === 0 && <p className="px-2 text-sm text-muted">Nenhum arquivo anexado (até 10 MB cada).</p>}
          <ul>
            {(files.data ?? []).map((f) => (
              <li key={f.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted/60">
                <FileText className="size-5 shrink-0 text-muted" aria-hidden="true" />
                <span className="min-w-0 flex-1"><span className="block truncate text-text">{f.name}</span><span className="text-xs text-muted">{formatSize(f.size_bytes)} · {formatWhen(f.created_at)}</span></span>
                <IconButton label={`Baixar ${f.name}`} onClick={() => void download(f.path)}><Download className="size-4" aria-hidden="true" /></IconButton>
                <IconButton label={`Remover ${f.name}`} onClick={() => void actions.removeFile(f)}><Trash2 className="size-4" aria-hidden="true" /></IconButton>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === 'history' && (
        <Card className="p-0 sm:p-0">
          {(activity.data ?? []).length === 0 && <p className="p-5 text-sm text-muted">O histórico de atividades aparecerá aqui.</p>}
          <ul className="divide-y divide-border">
            {(activity.data ?? []).map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 text-sm">
                <span className="text-text">{a.message}</span>
                <span className="text-xs text-muted">{formatWhen(a.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ProjectDialog open={editing} project={project} onClose={() => setEditing(false)} />
      <TaskDialog
        open={taskDialog.open}
        task={taskDialog.task}
        defaults={taskDialog.task ? undefined : { projectId: project.id }}
        onClose={() => setTaskDialog((d) => ({ ...d, open: false }))}
        onSaved={(t) => { if (!taskDialog.task && t.project_id === project.id) void actions.log(project.id, `Tarefa criada: ${t.title}`) }}
      />
      <NoteDialog state={noteDialog} onClose={() => setNoteDialog((d) => ({ ...d, open: false }))} projectId={project.id} />
    </div>
  )
}

function NoteDialog({ state, onClose, projectId }: { state: { open: boolean; note: ProjectNote | null }; onClose: () => void; projectId: string }) {
  return (
    <Dialog open={state.open} onClose={onClose} title={state.note ? 'Editar anotação' : 'Nova anotação'} size="lg">
      <NoteForm note={state.note} projectId={projectId} onClose={onClose} />
    </Dialog>
  )
}

function NoteForm({ note, projectId, onClose }: { note: ProjectNote | null; projectId: string; onClose: () => void }) {
  const actions = useProjectActions()
  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        const ok = await actions.saveNote(projectId, { id: note?.id, title: title.trim(), body })
        setBusy(false)
        if (ok !== null) onClose()
      }}
    >
      <Input aria-label="Título da anotação" placeholder="Título (opcional)" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Textarea aria-label="Texto da anotação" rows={10} maxLength={20000} autoFocus value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        {note ? <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={async () => { await actions.removeNote(note.id); onClose() }}>Excluir</Button> : <span />}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={busy} disabled={!title.trim() && !body.trim()}>Salvar</Button>
        </div>
      </div>
    </form>
  )
}
