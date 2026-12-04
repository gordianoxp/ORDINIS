import { supabase } from '@/lib/supabase'
import type { JournalEntry, JournalImage } from '../types'

export type EntryPayload = Pick<JournalEntry, 'title' | 'body' | 'entry_date' | 'tags'>
const BUCKET = 'journal-images'
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function listEntries(): Promise<JournalEntry[]> {
  const { data, error } = await supabase.from('journal_entries').select('*').is('deleted_at', null).order('entry_date', { ascending: false }).limit(3000)
  if (error) throw error
  return data
}
export async function saveEntry(id: string | null, payload: EntryPayload): Promise<JournalEntry> {
  const { data, error } = id
    ? await supabase.from('journal_entries').update(payload).eq('id', id).select('*').single()
    : await supabase.from('journal_entries').insert(payload).select('*').single()
  if (error) throw error
  return data
}
export async function listImages(entryId: string): Promise<JournalImage[]> {
  const { data, error } = await supabase.from('journal_images').select('*').eq('entry_id', entryId).order('created_at')
  if (error) throw error
  return data
}
export async function uploadImage(userId: string, entryId: string, file: File): Promise<void> {
  if (!TYPES.includes(file.type)) throw new Error('Use imagens JPG, PNG, WebP ou GIF.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Cada imagem deve ter no máximo 5 MB.')
  const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'img'
  const path = `${userId}/${entryId}/${crypto.randomUUID()}.${ext}`
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (uploadError) throw new Error('Não foi possível enviar a imagem. Tente novamente.')
  const { error } = await supabase.from('journal_images').insert({ entry_id: entryId, path, name: file.name.slice(0, 255) })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw error
  }
}
export async function removeImage(image: JournalImage): Promise<void> {
  const { error } = await supabase.from('journal_images').delete().eq('id', image.id)
  if (error) throw error
  await supabase.storage.from(BUCKET).remove([image.path])
}
export async function imageUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  if (error) throw error
  return data.signedUrl
}
