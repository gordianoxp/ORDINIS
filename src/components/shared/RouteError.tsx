import { ErrorScreen } from './ErrorBoundary'

export function RouteError() {
  return <ErrorScreen onRetry={() => window.location.assign(import.meta.env.BASE_URL)} />
}
