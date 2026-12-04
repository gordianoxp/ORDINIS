import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'

type State = { hasError: boolean }

/** Evita tela em branco quando algo inesperado quebra a interface. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro de interface:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return <ErrorScreen onRetry={() => window.location.reload()} />
  }
}

export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-lg font-semibold text-text">Algo deu errado</h1>
      <p className="max-w-sm text-sm text-muted">
        Ocorreu um erro inesperado. Seus dados salvos não foram afetados. Recarregue a página para continuar.
      </p>
      <Button onClick={onRetry}>Recarregar página</Button>
    </div>
  )
}
