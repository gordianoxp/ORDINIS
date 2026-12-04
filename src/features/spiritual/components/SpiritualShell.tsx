import { NavLink, Outlet } from 'react-router-dom'
import { BookOpen, CalendarDays, ClipboardCheck, Cross, HandHeart, Library, NotebookPen, ScrollText, StickyNote, Sunrise } from 'lucide-react'
import type { IconComponent } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

export type SpiritualSection = { path: string; label: string; icon: IconComponent; summary: string }

/** Fonte única das seções do módulo (sub-menu e atalhos do painel). */
export const SPIRITUAL_SECTIONS: SpiritualSection[] = [
  { path: 'oracoes', label: 'Orações', icon: HandHeart, summary: 'Biblioteca de orações, favoritas e orações pessoais.' },
  { path: 'rosario', label: 'Santo Rosário', icon: Cross, summary: 'Mistérios, meditações e acompanhamento da recitação.' },
  { path: 'calendario-liturgico', label: 'Calendário litúrgico', icon: CalendarDays, summary: 'Calendário romano de 1962: tempos, festas e cores.' },
  { path: 'leituras', label: 'Leituras', icon: Library, summary: 'Livros espirituais, progresso, metas e anotações.' },
  { path: 'exame-de-consciencia', label: 'Exame de consciência', icon: ClipboardCheck, summary: 'Roteiros de reflexão e registros privados.' },
  { path: 'regra-de-vida', label: 'Regra de vida', icon: ScrollText, summary: 'Suas práticas, no seu ritmo.' },
  { path: 'sacramentos', label: 'Sacramentos', icon: Sunrise, summary: 'Registros pessoais e privados da vida sacramental.' },
  { path: 'diario', label: 'Diário espiritual', icon: NotebookPen, summary: 'Reflexões e propósitos, separados do Diário geral.' },
  { path: 'anotacoes', label: 'Anotações', icon: StickyNote, summary: 'Pensamentos, citações, referências e estudos.' },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
    isActive ? 'bg-primary/15 font-medium text-text ring-1 ring-inset ring-primary/30' : 'text-muted hover:bg-surface-muted hover:text-text',
  )

/** Estrutura do módulo: sub-menu rolável (celular) e conteúdo da seção. */
export function SpiritualShell() {
  return (
    <div className="space-y-6">
      <nav aria-label="Vida Espiritual" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1 rounded-xl border border-border bg-surface/70 p-1">
          <li>
            <NavLink to="/vida-espiritual" end className={linkClass}>
              <BookOpen className="size-4 text-gold" strokeWidth={1.75} aria-hidden="true" />
              Painel
            </NavLink>
          </li>
          {SPIRITUAL_SECTIONS.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink to={`/vida-espiritual/${path}`} className={linkClass}>
                <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  )
}
