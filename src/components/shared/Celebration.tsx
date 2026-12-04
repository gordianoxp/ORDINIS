import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type Celebration = { emoji: string; title: string; text?: string }
type Ctx = { celebrate: (c: Celebration) => void }
const CelebrationContext = createContext<Ctx | null>(null)

/** Comemoração discreta de conquistas: um cartão que sobe, com o emoji "pulando" e some sozinho. */
export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(Celebration & { id: number }) | null>(null)

  const celebrate = useCallback((c: Celebration) => {
    const id = Date.now()
    setCurrent({ ...c, id })
    window.setTimeout(() => setCurrent((now) => (now?.id === id ? null : now)), 4200)
  }, [])

  const value = useMemo(() => ({ celebrate }), [celebrate])

  return (
    <CelebrationContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(1.5rem,env(safe-area-inset-top))] z-[70] flex justify-center px-4">
        {current && (
          <div
            key={current.id}
            role="status"
            className="animate-rise-in pointer-events-auto flex items-center gap-4 card-surface rounded-2xl border border-border bg-surface px-5 py-4 shadow-xl"
          >
            <span className="animate-pop text-4xl" aria-hidden="true">
              {current.emoji}
            </span>
            <div>
              <p className="font-serif text-xl font-medium text-text">{current.title}</p>
              {current.text && <p className="text-sm text-muted">{current.text}</p>}
            </div>
          </div>
        )}
      </div>
    </CelebrationContext.Provider>
  )
}

export function useCelebration(): Ctx {
  const ctx = useContext(CelebrationContext)
  if (!ctx) throw new Error('useCelebration deve ser usado dentro de <CelebrationProvider>.')
  return ctx
}
