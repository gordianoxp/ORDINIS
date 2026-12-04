import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { CelebrationProvider } from '@/components/shared/Celebration'
import { ToastProvider } from '@/components/shared/Toast'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { ThemeController } from '@/features/profile/components/ThemeController'
import { queryClient } from '@/lib/queryClient'
import { router } from './router'

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <CelebrationProvider>
              <ThemeController />
              <RouterProvider router={router} />
            </CelebrationProvider>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
