import type { ReactNode } from 'react'
import { CalendarDays, ListChecks, Repeat } from 'lucide-react'
import { ArcsPattern } from '@/components/shared/ArcsPattern'
import { Brand, LogoMark } from '@/components/shared/Brand'
import { Card } from '@/components/ui/Card'

const highlights = [
  { icon: ListChecks, text: 'Tarefas, projetos e objetivos em um só lugar' },
  { icon: CalendarDays, text: 'Calendário que reúne compromissos, prazos e hábitos' },
  { icon: Repeat, text: 'Rotina com calma, sem competição' },
]

export function AuthLayout({ title, description, children, footer }: {
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="grid min-h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-[image:var(--grad-primary)] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <ArcsPattern className="pointer-events-none absolute -bottom-24 -right-24 size-[34rem] opacity-[0.14]" />
        <div className="relative flex items-center gap-3">
          <LogoMark className="size-8" />
          <span className="font-serif text-2xl font-medium tracking-tight">Ordinis</span>
        </div>
        <div className="relative max-w-sm">
          <p className="font-serif text-4xl font-medium leading-tight tracking-tight">Ordem para a vida.</p>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm leading-snug opacity-90">
                <Icon className="mt-0.5 size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs opacity-70">Seus dados ficam protegidos e sincronizados entre seus dispositivos.</p>
      </aside>

      <main className="flex flex-col items-center justify-center gap-6 px-4 py-10">
        <Brand showSlogan className="items-center text-center lg:hidden" />
        <Card className="w-full max-w-sm">
          <h1 className="font-serif text-2xl font-medium text-text">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          <div className="mt-5">{children}</div>
        </Card>
        {footer && <p className="text-sm text-muted">{footer}</p>}
      </main>
    </div>
  )
}
