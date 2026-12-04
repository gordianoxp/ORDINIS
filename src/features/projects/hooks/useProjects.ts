import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'
import { restoreRow, softDelete } from '@/lib/crud'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import type { Task } from '@/features/tasks/types'
import { projectProgress, type Progress } from '@/features/goals/lib/progress'
import {
  addStage, createProject, listActivity, listFiles, listNotes, listProjects, listStages, logActivity, removeCover, removeFile,
  removeNote, removeStage, saveNote, setStageDone, signedUrl, updateProject, uploadCover, uploadFile, type ProjectPayload,
} from '../services/projectsService'
import { PROJECT_STATUS_LABEL, type Project, type ProjectFile, type ProjectStage, type ProjectStatus } from '../types'

const KEYS = [['projects'], ['project-stages'], ['project-notes'], ['project-files'], ['project-activity'], ['tasks']] as const

export const useProjects = () => useOwnedQuery(['projects'], listProjects)
export const useStages = () => useOwnedQuery(['project-stages'], listStages)
export const useProjectNotes = (id: string) => useOwnedQuery(['project-notes', id], () => listNotes(id))
export const useProjectFiles = (id: string) => useOwnedQuery(['project-files', id], () => listFiles(id))
export const useProjectActivity = (id: string) => useOwnedQuery(['project-activity', id], () => listActivity(id))

/** URL temporária (o bucket é privado). */
export function useSignedUrl(path: string | null | undefined) {
  return useQuery({ queryKey: ['signed-url', 'project-files', path], queryFn: () => signedUrl(path!), enabled: Boolean(path), staleTime: 50 * 60 * 1000 })
}

export function projectProgressFor(project: Project, stages: ProjectStage[], tasks: Task[]): Progress {
  const own = stages.filter((s) => s.project_id === project.id)
  const linked = tasks.filter((t) => t.project_id === project.id)
  return projectProgress({
    finished: project.status === 'done',
    stagesDone: own.filter((s) => s.done).length,
    stagesTotal: own.length,
    tasksDone: linked.filter((t) => t.status === 'done').length,
    tasksTotal: linked.length,
  })
}

export function useProjectActions() {
  const { user } = useAuth()
  const { run, toast } = useRunner(KEYS)
  const log = (projectId: string, message: string) => logActivity(projectId, message).catch(() => undefined)

  return {
    save: (project: Project | null, payload: ProjectPayload) =>
      run(async () => {
        if (project) {
          await updateProject(project.id, payload)
          if (project.status !== payload.status) await log(project.id, `Situação alterada para “${PROJECT_STATUS_LABEL[payload.status]}”`)
          return project.id
        }
        const created = await createProject(payload)
        await log(created.id, 'Projeto criado')
        return created.id
      }),
    setStatus: (project: Project, status: ProjectStatus) =>
      run(async () => {
        await updateProject(project.id, { status })
        await log(project.id, `Situação alterada para “${PROJECT_STATUS_LABEL[status]}”`)
        return true
      }),
    remove: (project: Project) =>
      run(async () => {
        await softDelete('projects', project.id)
        toast('Projeto excluído.', 'success', { label: 'Desfazer', onClick: () => void restoreRow('projects', project.id).then(() => run(async () => true)) })
        return true
      }),
    addStage: (projectId: string, title: string, position: number) => run(async () => { await addStage(projectId, title, position); await log(projectId, `Etapa adicionada: ${title.trim()}`) }),
    toggleStage: (stage: ProjectStage) => run(async () => { await setStageDone(stage.id, !stage.done); await log(stage.project_id, `${stage.done ? 'Etapa reaberta' : 'Etapa concluída'}: ${stage.title}`) }),
    removeStage: (stage: ProjectStage) => run(() => removeStage(stage.id)),
    saveNote: (projectId: string, note: { id?: string; title: string; body: string }) => run(async () => { await saveNote(projectId, note); if (!note.id) await log(projectId, 'Anotação adicionada') }),
    removeNote: (id: string) => run(() => removeNote(id)),
    uploadFile: (projectId: string, file: File) => run(async () => { await uploadFile(user!.id, projectId, file); await log(projectId, `Arquivo anexado: ${file.name}`) }),
    removeFile: (file: ProjectFile) => run(async () => { await removeFile(file); await log(file.project_id, `Arquivo removido: ${file.name}`) }),
    uploadCover: (project: Pick<Project, 'id' | 'cover_path'>, file: File) => run(() => uploadCover(user!.id, project, file)),
    removeCover: (project: Project) => run(() => removeCover(project)),
    log: (projectId: string, message: string) => run(() => logActivity(projectId, message)),
  }
}
