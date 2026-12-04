import type { Database } from '@/types/database.types'

type T = Database['public']['Tables']
export type Project = T['projects']['Row']
export type ProjectStage = T['project_stages']['Row']
export type ProjectNote = T['project_notes']['Row']
export type ProjectFile = T['project_files']['Row']
export type ProjectActivity = T['project_activity']['Row']
export type ProjectStatus = Project['status']

export const PROJECT_STATUSES: ProjectStatus[] = ['planning', 'active', 'paused', 'done']
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: 'Planejamento',
  active: 'Em andamento',
  paused: 'Pausado',
  done: 'Concluído',
}
