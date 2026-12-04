import { PageHeader } from '@/components/shared/PageHeader'
import { Card } from '@/components/ui/Card'
import { ModuleIcon } from '@/components/ui/ModuleIcon'
import { usePageTitle } from '@/lib/usePageTitle'
import { ALL_NAV } from '@/app/navigation'

/** Apresentação dos módulos que ainda não foram liberados (sem funções simuladas). */
export function ModulePlaceholderPage({ moduleId }: { moduleId: string }) {
  const item = ALL_NAV.find((nav) => nav.id === moduleId)
  usePageTitle(item?.label ?? 'Módulo')
  if (!item) return null

  return (
    <div className="space-y-6">
      <PageHeader title={item.label} />
      <Card className="max-w-xl">
        <div className="flex items-start gap-4">
          {item.module ? (
            <ModuleIcon module={item.module} icon={item.icon} className="size-12 rounded-xl" iconClassName="size-6" />
          ) : null}
          <div>
            <p className="text-text">{item.summary}</p>
            <p className="mt-3 text-sm text-muted">Este módulo ainda não foi liberado. Ele aparecerá aqui assim que estiver pronto.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
