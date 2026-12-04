import { createBrowserRouter } from 'react-router-dom'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { RouteError } from '@/components/shared/RouteError'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/components/RouteGuards'
import { ModulePlaceholderPage } from '@/features/modules/pages/ModulePlaceholderPage'
import { AppLayout } from './AppLayout'
import { PRIMARY_NAV } from './navigation'

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: '/entrar', element: <LoginPage /> },
          { path: '/cadastrar', element: <RegisterPage /> },
          { path: '/recuperar-senha', element: <ForgotPasswordPage /> },
        ],
      },
      // Destino do link do e-mail de recuperação (precisa da sessão temporária)
      { path: '/redefinir-senha', element: <ResetPasswordPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/dashboard/pages/DashboardPage')).DashboardPage,
                }),
              },
              {
                path: 'tarefas',
                lazy: async () => ({ Component: (await import('@/features/tasks/pages/TasksPage')).TasksPage }),
              },
              {
                path: 'calendario',
                lazy: async () => ({ Component: (await import('@/features/calendar/pages/CalendarPage')).CalendarPage }),
              },
              {
                path: 'habitos',
                lazy: async () => ({ Component: (await import('@/features/habits/pages/HabitsPage')).HabitsPage }),
              },
              {
                path: 'constancia',
                lazy: async () => ({ Component: (await import('@/features/streaks/pages/StreaksPage')).StreaksPage }),
              },
              {
                path: 'constancia/:id',
                lazy: async () => ({ Component: (await import('@/features/streaks/pages/StreakDetailPage')).StreakDetailPage }),
              },
              { path: 'objetivos', lazy: async () => ({ Component: (await import('@/features/goals/pages/GoalsPage')).GoalsPage }) },
              { path: 'objetivos/:id', lazy: async () => ({ Component: (await import('@/features/goals/pages/GoalDetailPage')).GoalDetailPage }) },
              { path: 'projetos', lazy: async () => ({ Component: (await import('@/features/projects/pages/ProjectsPage')).ProjectsPage }) },
              { path: 'projetos/:id', lazy: async () => ({ Component: (await import('@/features/projects/pages/ProjectDetailPage')).ProjectDetailPage }) },
              { path: 'financas', lazy: async () => ({ Component: (await import('@/features/finance/pages/FinancePage')).FinancePage }) },
              { path: 'diario', lazy: async () => ({ Component: (await import('@/features/journal/pages/JournalPage')).JournalPage }) },
              {
                path: 'vida-espiritual',
                lazy: async () => ({ Component: (await import('@/features/spiritual/components/SpiritualShell')).SpiritualShell }),
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('@/features/spiritual/pages/SpiritualHomePage')).SpiritualHomePage }) },
                  { path: 'oracoes', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/PrayersPage')).PrayersPage }) },
                  { path: 'rosario', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/RosaryPage')).RosaryPage }) },
                  { path: 'calendario-liturgico', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/LiturgicalCalendarPage')).LiturgicalCalendarPage }) },
                  { path: 'leituras', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/ReadingsPage')).ReadingsPage }) },
                  { path: 'exame-de-consciencia', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/ExamPage')).ExamPage }) },
                  { path: 'regra-de-vida', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/RulePage')).RulePage }) },
                  { path: 'sacramentos', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/SacramentsPage')).SacramentsPage }) },
                  { path: 'diario', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/SpiritualJournalPage')).SpiritualJournalPage }) },
                  { path: 'anotacoes', lazy: async () => ({ Component: (await import('@/features/spiritual/pages/SpiritualNotesPage')).SpiritualNotesPage }) },
                ],
              },
              ...PRIMARY_NAV.filter((item) => item.comingSoon).map((item) => ({
                path: item.path.slice(1),
                element: <ModulePlaceholderPage moduleId={item.id} />,
              })),
              {
                path: 'perfil',
                lazy: async () => ({ Component: (await import('@/features/profile/pages/ProfilePage')).ProfilePage }),
              },
              {
                path: 'configuracoes',
                lazy: async () => ({
                  Component: (await import('@/features/settings/pages/SettingsPage')).SettingsPage,
                }),
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
