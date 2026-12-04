import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { usePageTitle } from '@/lib/usePageTitle'
import { AccountCard } from '../components/AccountCard'
import { NotificationsCard } from '../components/NotificationsCard'
import { PreferencesCard } from '../components/PreferencesCard'

export function SettingsPage() {
  usePageTitle('Configurações')
  const { data: profile, isPending, isError } = useProfile()

  if (isPending) return <Spinner className="size-6" label="Carregando configurações…" />
  if (isError || !profile) return <Alert>Não foi possível carregar suas configurações. Tente recarregar a página.</Alert>

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Configurações" />
      <PreferencesCard profile={profile} />
      <NotificationsCard />
      <AccountCard />
    </div>
  )
}
