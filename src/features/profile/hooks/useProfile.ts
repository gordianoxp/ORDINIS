import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  getAvatarUrl,
  getProfile,
  removeAvatar,
  updateProfile,
  uploadAvatar,
  type Profile,
  type ProfileUpdate,
} from '../services/profileService'

export const profileKey = (userId: string | undefined) => ['profile', userId] as const

export function useProfile() {
  const { user } = useAuth()
  return useQuery({
    queryKey: profileKey(user?.id),
    queryFn: () => getProfile(user!.id),
    enabled: Boolean(user),
  })
}

/** URL assinada da foto (válida por 1 h; renovada a cada 50 min). */
export function useAvatarUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['avatar-url', path],
    queryFn: () => getAvatarUrl(path!),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
  })
}

export function useUpdateProfile() {
  const { user } = useAuth()
  const client = useQueryClient()
  const key = profileKey(user?.id)

  return useMutation({
    mutationKey: ['profile-update'],
    mutationFn: (patch: ProfileUpdate) => updateProfile(user!.id, patch),
    // Atualização otimista: a interface responde na hora e volta atrás se o servidor recusar
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData<Profile>(key)
      if (previous) client.setQueryData<Profile>(key, { ...previous, ...patch } as Profile)
      return { previous }
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) client.setQueryData(key, context.previous)
    },
    onSuccess: (profile: Profile) => {
      // Se outra alteração ainda está em andamento, deixa que ela finalize o estado
      if (client.isMutating({ mutationKey: ['profile-update'] }) <= 1) client.setQueryData(key, profile)
    },
  })
}

export function useUploadAvatar() {
  const { user } = useAuth()
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ file, previousPath }: { file: File; previousPath: string | null }) =>
      uploadAvatar(user!.id, file, previousPath),
    onSuccess: (profile: Profile) => client.setQueryData(profileKey(user?.id), profile),
  })
}

export function useRemoveAvatar() {
  const { user } = useAuth()
  const client = useQueryClient()
  return useMutation({
    mutationFn: (currentPath: string | null) => removeAvatar(user!.id, currentPath),
    onSuccess: (profile: Profile) => client.setQueryData(profileKey(user?.id), profile),
  })
}
