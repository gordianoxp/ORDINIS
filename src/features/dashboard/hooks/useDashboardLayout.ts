import { useCallback, useMemo } from 'react'
import { useToast } from '@/components/shared/Toast'
import { useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile'
import { DEFAULT_LAYOUT, normalizeLayout, type DashboardLayout } from '../lib/layout'

/** Layout do dashboard, salvo no perfil (sincroniza entre dispositivos). */
export function useDashboardLayout() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const { toast } = useToast()

  const layout = useMemo(() => normalizeLayout(profile?.dashboard_layout), [profile?.dashboard_layout])

  const save = useCallback(
    (next: DashboardLayout) => {
      update.mutate(
        { dashboard_layout: next },
        { onError: () => toast('Não foi possível salvar a disposição do painel.', 'error') },
      )
    },
    [update, toast],
  )

  const reset = useCallback(() => save(DEFAULT_LAYOUT), [save])

  return { layout, save, reset }
}
