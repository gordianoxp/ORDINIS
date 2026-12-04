import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/shared/Toast'
import { friendlyError } from '@/features/auth/services/authService'

/**
 * Executa uma ação de dados: em caso de erro avisa o usuário; em qualquer caso
 * atualiza as listas indicadas. Devolve null quando a ação falha.
 */
export function useRunner(keys: readonly (readonly string[])[]) {
  const client = useQueryClient()
  const { toast } = useToast()
  const refresh = () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })))

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    try {
      const result = await fn()
      await refresh()
      return result
    } catch (error) {
      toast(friendlyError(error), 'error')
      await refresh()
      return null
    }
  }
  return { run, refresh, toast, client }
}
