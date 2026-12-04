import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PapalKeysIcon } from '@/components/shared/PapalKeysIcon'
import { EmptyArt } from '@/components/ui/EmptyArt'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { computeDashboard } from '../lib/dashboardData'
import { WIDGET_IDS } from '../lib/layout'
import { WIDGETS, type WidgetCtx } from './widgets'

const data = computeDashboard({
  today: '2026-11-20', nowMinutes: 600, timeZone: 'America/Sao_Paulo', weekStartsOn: 0,
  tasks: [], events: [], habits: [], habitLogs: new Map(),
})
const ctx = (over: Partial<WidgetCtx>): WidgetCtx => ({
  demo: false, loading: false, data, onCreate: () => {}, onOpenTask: () => {}, onToggleTask: () => {}, onSetHabit: () => {}, onToggleStreak: () => {}, ...over,
})
const html = (node: React.ReactNode) => renderToString(<MemoryRouter>{node}</MemoryRouter>)

describe('widgets do painel', () => {
  for (const id of WIDGET_IDS) {
    it(`${id}: renderiza em modo real, de exemplo e carregando`, () => {
      for (const over of [{}, { demo: true }, { loading: true }]) {
        expect(html(WIDGETS[id].render(ctx(over))).length).toBeGreaterThan(10)
      }
    })
  }

  it('acesso rápido: todos os atalhos estão ativos', () => {
    const out = html(WIDGETS['quick-create'].render(ctx({})))
    expect((out.match(/disabled=""/g) ?? []).length).toBe(0)
    expect(out).toContain('Nova tarefa')
  })
})

describe('elementos visuais', () => {
  it('ícone do brasão papal renderiza com cor herdada', () => {
    const out = html(<PapalKeysIcon className="size-5" />)
    expect(out).toContain('currentColor')
    expect(out).toContain('<circle')
  })
  it('anel de progresso limita o valor entre 0 e 100', () => {
    expect(html(<ProgressRing value={250} label="x" />)).toContain('aria-valuenow="100"')
    expect(html(<ProgressRing value={-5} label="x" />)).toContain('aria-valuenow="0"')
  })
  it('ilustrações de estado vazio renderizam para cada módulo', () => {
    for (const kind of ['tasks', 'calendar', 'habits', 'generic'] as const) expect(html(<EmptyArt kind={kind} />)).toContain('<svg')
  })
})
