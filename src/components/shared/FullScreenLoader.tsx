import { Spinner } from '@/components/ui/Spinner'

export function FullScreenLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex min-h-full items-center justify-center">
      <Spinner className="size-8" label={label} />
    </div>
  )
}
