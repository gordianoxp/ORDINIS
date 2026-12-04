import { supabase } from '@/lib/supabase'
import type { Project, ProjectActivity, ProjectFile, ProjectNote, ProjectStage, ProjectStatus } from '../types'

export type ProjectPayload = Pick<Project, 'name' | 'description' | 'status' | 'category_id' | 'start_date' | 'due_date'>
const BUCKET = 'project-files'
const MAX_BYTES = 10 * 1024 * 1024

export async function listProjects(): Promise<Project[]> {
  const { data, error } = await supabase.from('projects').select('*').is('deleted_at', null).order('created_at', { ascending: false }).limit(500)
  if (error) throw error
  return data
}
export async function listStages(): Promise<ProjectStage[]> {
  const { data, error } = await supabase.from('project_stages').select('*').order('position', { ascending: true }).limit(5000)
  if (error) throw error
  return data
}
export async function createProject(payload: ProjectPayload): Promise<Project> {
  const { data, error } = await supabase.from('projects').insert(payload).select('*').single()
  if (error) throw error
  return data
}
export async function updateProject(id: string, patch: Partial<ProjectPayload> & { cover_path?: string | null }): Promise<void> {
  const { error } = await supabase.from('projects').update(patch).eq('id', id)
  if (error) throw error
}
export async function setProjectStatus(id: string, status: ProjectStatus): Promise<void> {
  return updateProject(id, { status })
}

export async function addStage(projectId: string, title: string, position: number): Promise<void> {
  const { error } = await supabase.from('project_stages').insert({ project_id: projectId, title: title.trim(), position })
  if (error) throw error
}
export async function setStageDone(id: string, done: boolean): Promise<void> {
  const { error } = await supabase.from('project_stages').update({ done }).eq('id', id)
  if (error) throw error
}
export async function removeStage(id: string): Promise<void> {
  const { error } = await supabase.from('project_stages').delete().eq('id', id)
  if (error) throw error
}

export async function listNotes(projectId: string): Promise<ProjectNote[]> {
  const { data, error } = await supabase.from('project_notes').select('*').eq('project_id', projectId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}
export async function saveNote(projectId: string, note: { id?: string; title: string; body: string }): Promise<void> {
  const query = note.id
    ? supabase.from('project_notes').update({ title: note.title, body: note.body }).eq('id', note.id)
    : supabase.from('project_notes').insert({ project_id: projectId, title: note.title, body: note.body })
  const { error } = await query
  if (error) throw error
}
export async function removeNote(id: string): Promise<void> {
  const { error } = await supabase.from('project_notes').delete().eq('id', id)
  if (error) throw error
}

export async function listFiles(projectId: string): Promise<ProjectFile[]> {
  const { data, error } = await supabase.from('project_files').select('*').eq('project_id', projectId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

const safeName = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-80)

export async function uploadFile(userId: string, projectId: string, file: File): Promise<void> {
  if (file.size > MAX_BYTES) throw new Error('O arquivo deve ter no máximo 10 MB.')
  const path = `${userId}/${projectId}/${crypto.randomUUID()}-${safeName(file.name)}`
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined })
  if (uploadError) throw new Error('Não foi possível enviar o arquivo. Tente novamente.')
  const { error } = await supabase.from('project_files').insert({ project_id: projectId, path, name: file.name, size_bytes: file.size, mime_type: file.type })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw error
  }
}
export async function removeFile(file: ProjectFile): Promise<void> {
  const { error } = await supabase.from('project_files').delete().eq('id', file.id)
  if (error) throw error
  await supabase.storage.from(BUCKET).remove([file.path])
}
export async function signedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  if (error) throw error
  return data.signedUrl
}

export async function uploadCover(userId: string, project: Pick<Project, 'id' | 'cover_path'>, file: File): Promise<void> {
  if (!file.type.startsWith('image/')) throw new Error('A capa deve ser uma imagem.')
  if (file.size > 5 * 1024 * 1024) throw new Error('A capa deve ter no máximo 5 MB.')
  const path = `${userId}/covers/${project.id}-${Date.now()}.${file.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'img'}`
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (uploadError) throw new Error('Não foi possível enviar a capa. Tente novamente.')
  await updateProject(project.id, { cover_path: path })
  if (project.cover_path) await supabase.storage.from(BUCKET).remove([project.cover_path])
}
export async function removeCover(project: Project): Promise<void> {
  await updateProject(project.id, { cover_path: null })
  if (project.cover_path) await supabase.storage.from(BUCKET).remove([project.cover_path])
}

export async function listActivity(projectId: string): Promise<ProjectActivity[]> {
  const { data, error } = await supabase.from('project_activity').select('*').eq('project_id', projectId).order('created_at', { ascending: false }).limit(100)
  if (error) throw error
  return data
}
export async function logActivity(projectId: string, message: string): Promise<void> {
  const { error } = await supabase.from('project_activity').insert({ project_id: projectId, message: message.slice(0, 300) })
  if (error) throw error
}
