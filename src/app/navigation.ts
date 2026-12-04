import {
  CalendarDays,
  Flame,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Repeat,
  Settings,
  Target,
  Wallet,
} from 'lucide-react'
import type { IconComponent } from '@/components/ui/icon'
import type { ModuleKey } from '@/components/ui/ModuleIcon'
import { PapalKeysIcon } from '@/components/shared/PapalKeysIcon'

export type NavItem = {
  id: string
  label: string
  path: string
  icon: IconComponent
  /** Cor de identidade do módulo (ícone do menu e dos widgets). */
  module?: ModuleKey
  /** Módulos ainda não liberados mostram uma página de apresentação. */
  comingSoon?: boolean
  summary?: string
}

/** Fonte única do menu lateral e das rotas dos módulos. */
export const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard },
  {
    id: 'tarefas',
    module: 'tasks',
    label: 'Tarefas',
    path: '/tarefas',
    icon: ListChecks,
        summary: 'Crie, priorize e acompanhe tarefas em lista ou Kanban, com prazos, categorias, etiquetas e lembretes.',
  },
  {
    id: 'calendario',
    module: 'calendar',
    label: 'Calendário',
    path: '/calendario',
    icon: CalendarDays,
        summary: 'Veja compromissos, prazos de tarefas e hábitos com horário nas visões diária, semanal, mensal e de agenda.',
  },
  {
    id: 'habitos',
    module: 'habits',
    label: 'Hábitos',
    path: '/habitos',
    icon: Repeat,
        summary: 'Acompanhe hábitos diários, semanais ou personalizados, com histórico e estatísticas, sem competição.',
  },
  {
    id: 'constancia',
    module: 'streak',
    label: 'Constância',
    path: '/constancia',
    icon: Flame,
    summary: 'Sequências de dias para manter o que importa, com calendário, estatísticas e conquistas.',
  },
  {
    id: 'objetivos',
    module: 'goals',
    label: 'Objetivos',
    path: '/objetivos',
    icon: Target,
        summary: 'Defina objetivos com etapas e prazos e vincule tarefas e hábitos ao que importa no médio e longo prazo.',
  },
  {
    id: 'projetos',
    module: 'projects',
    label: 'Projetos',
    path: '/projetos',
    icon: FolderKanban,
        summary: 'Organize projetos pessoais com etapas, anotações, arquivos e histórico, em lista ou Kanban.',
  },
  {
    id: 'financas',
    module: 'finance',
    label: 'Finanças',
    path: '/financas',
    icon: Wallet,
        summary: 'Registre receitas e despesas, defina limites de gasto e acompanhe seu saldo com gráficos claros.',
  },
  {
    id: 'diario',
    module: 'diary',
    label: 'Diário',
    path: '/diario',
    icon: NotebookPen,
        summary: 'Um espaço privado para escrever registros longos, com imagens, etiquetas e busca.',
  },
  {
    id: 'vida-espiritual',
    module: 'spiritual',
    label: 'Vida Espiritual',
    path: '/vida-espiritual',
    icon: PapalKeysIcon,
    summary: 'Orações, Santo Rosário, calendário litúrgico, leitura espiritual e regra de vida, em um módulo católico próprio.',
  },
]

export const SETTINGS_NAV: NavItem = {
  id: 'configuracoes',
  label: 'Configurações',
  path: '/configuracoes',
  icon: Settings,
}

export const ALL_NAV: NavItem[] = [...PRIMARY_NAV, SETTINGS_NAV]
