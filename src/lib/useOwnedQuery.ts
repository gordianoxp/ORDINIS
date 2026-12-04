import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'

/** Consulta atrelada ao usuário logado (a chave inclui o id, então nada vaza entre contas). */
export function useOwnedQuery<T>(key: readonly string[], fn: () => Promise<T>, enabled = true) {
  const { user } = useAuth()
  return useQuery({ queryKey: [...key, user?.id], queryFn: fn, enabled: Boolean(user) && enabled })
}
