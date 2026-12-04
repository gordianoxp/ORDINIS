import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database.types'
import { AppError } from '@/features/auth/services/authService'
import { validateAvatarFile } from '../schemas/profileSchemas'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

const AVATAR_BUCKET = 'avatars'

/** Busca o perfil. Se (por algum motivo) não existir, cria o próprio perfil. */
export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  if (data) return data

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({ id: userId })
    .select('*')
    .single()
  if (insertError) throw insertError
  return created
}

export async function updateProfile(userId: string, patch: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('*').single()
  if (error) throw error
  return data
}

function extensionFor(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

/** Envia a nova foto, atualiza o perfil e remove a foto anterior. */
export async function uploadAvatar(userId: string, file: File, previousPath: string | null): Promise<Profile> {
  const problem = validateAvatarFile(file)
  if (problem) throw new AppError(problem)

  const path = `${userId}/avatar-${Date.now()}.${extensionFor(file.type)}`
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw new AppError('Não foi possível enviar a foto. Tente novamente.')

  let profile: Profile
  try {
    profile = await updateProfile(userId, { avatar_path: path })
  } catch (error) {
    // Não deixa arquivo órfão se a atualização do perfil falhar
    await supabase.storage.from(AVATAR_BUCKET).remove([path])
    throw error
  }

  if (previousPath) await supabase.storage.from(AVATAR_BUCKET).remove([previousPath])
  return profile
}

export async function removeAvatar(userId: string, currentPath: string | null): Promise<Profile> {
  const profile = await updateProfile(userId, { avatar_path: null })
  if (currentPath) await supabase.storage.from(AVATAR_BUCKET).remove([currentPath])
  return profile
}

/** O bucket é privado: a imagem é exibida por meio de uma URL assinada temporária. */
export async function getAvatarUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(path, 60 * 60)
  if (error) throw error
  return data.signedUrl
}
