import { useState } from 'react'
import { Flame, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { EmojiTile, StreakCard } from '../components/StreakCard'
import { StreakDialog } from '../components/StreakDialog'
import { statsOf, useStreakActions, useStreakItems } from '../hooks/useStreaks'
import type { StreakFormValues } from '../schemas/streakSchemas'

const EXAMPLES: { name: string; emoji: string; color: StreakFormValues['color'] }[] = [
  { name: 'Leitura diária', emoji: '📖', color: 'blue' },
  { name: 'Oração', emoji: '🙏', color: 'amber' },
  { name: 'Estudo', emoji: '🎓', color: 'violet' },
  { name: 'Academia', emoji: '🏋️', color: 'rose' },
  { name: 'Natação', emoji: '🏊', color: 'teal' },
  { name: 'Prática de piano', emoji: '🎹', color: 'slate' },
  { name: 'Leitura espiritual', emoji: '📿', color: 'green' },
]

export function StreaksPage() {
  usePageTitle('Constância')
  const navigate = useNavigate()
  const { today } = useToday()
  const { items, loading, failed } = useStreakItems()
  const actions = useStreakActions()
  const [dialog, setDialog] = useState<{ open: boolean; preset?: Partial<StreakFormValues> }>({ open: false })
  const [showArchived, setShowArchived] = useState(false)

  const active = items.filter((i) => !i.streak.archived_at)
  const archived = items.filter((i) => i.streak.archived_at)
  const doneToday = active.filter((i) => statsOf(i, today).doneToday).length

  return (
    <div className="space-y-6">
      <PageHeader title="Constância" description="Mantenha o que importa, um dia de cada vez, e veja a sequência crescer.">
        <Button onClick={() => setDialog({ open: true })}>
          <Plus className="size-4" aria-hidden="true" />
          Criar constância
        </Button>
      </PageHeader>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="size-6" label="Carregando constâncias…" /></div>
      ) : failed ? (
        <Alert>Não foi possível carregar as constâncias. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-5 py-12 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl" style={{ backgroundColor: 'color-mix(in srgb, var(--m-streak) 14%, var(--surface))' }}>
            <Flame className="size-8" style={{ color: 'var(--m-streak)' }} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-2xl text-text">Comece sua primeira sequência</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Escolha algo que você quer fazer com regularidade. Cada dia cumprido acende a chama; dias fora da frequência que você definir nunca a apagam.
            </p>
          </div>
          <Button onClick={() => setDialog({ open: true })}>
            <Plus className="size-4" aria-hidden="true" />
            Criar constância
          </Button>
          <div className="max-w-lg">
            <p className="mb-2 text-xs text-muted">Ou parta de uma ideia (você pode mudar tudo depois):</p>
            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example.name}
                  type="button"
                  onClick={() => setDialog({ open: true, preset: { name: example.name, emoji: example.emoji, color: example.color } })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-text transition-colors hover:bg-surface-muted"
                >
                  <span aria-hidden="true">{example.emoji}</span>
                  {example.name}
                </button>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <>
          {active.length > 0 && (
            <p className="text-sm text-muted">
              {doneToday} de {active.length} {active.length === 1 ? 'constância concluída' : 'constâncias concluídas'} hoje.
            </p>
          )}
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {active.map((item) => (
              <StreakCard
                key={item.streak.id}
                item={item}
                today={today}
                onToggleToday={() => actions.toggleDay(item, today, today)}
                onOpen={() => navigate(`/constancia/${item.streak.id}`)}
              />
            ))}
          </ul>

          {archived.length > 0 && (
            <section aria-labelledby="arquivadas" className="space-y-3">
              <h2 id="arquivadas" className="font-serif text-xl font-medium text-text">
                <button type="button" aria-expanded={showArchived} onClick={() => setShowArchived((v) => !v)} className="rounded underline-offset-4 hover:underline">
                  Arquivadas ({archived.length})
                </button>
              </h2>
              {showArchived && (
                <ul className="space-y-2">
                  {archived.map((item) => (
                    <li key={item.streak.id} className="flex items-center gap-3 card-surface rounded-xl border border-border bg-surface px-4 py-3">
                      <EmojiTile emoji={item.streak.emoji} color={item.streak.color} className="size-10 text-xl opacity-70" />
                      <button type="button" onClick={() => navigate(`/constancia/${item.streak.id}`)} className="min-w-0 flex-1 truncate rounded text-left text-text">
                        {item.streak.name}
                        <span className="ml-2 text-xs text-muted">maior sequência: {statsOf(item, today).best}</span>
                      </button>
                      <Button variant="secondary" onClick={() => void actions.archive(item.streak, false)}>
                        Restaurar
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      <StreakDialog
        open={dialog.open}
        preset={dialog.preset}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onSaved={(id) => navigate(`/constancia/${id}`)}
      />
    </div>
  )
}
