import { categoryColorVar } from '@/components/ui/ColorDot'
import { formatCents } from '../lib/financeStats'
import type { CategoryTotal, MonthPoint } from '../lib/financeStats'
import type { FinCategory } from '../types'

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const monthLabel = (m: string) => MONTH_SHORT[Number(m.slice(5, 7)) - 1] ?? m

/** Evolução mensal: receitas × despesas dos últimos meses (SVG próprio, com tabela para leitores de tela). */
export function MonthlyChart({ series }: { series: MonthPoint[] }) {
  const max = Math.max(1, ...series.flatMap((p) => [p.income, p.expense]))
  const W = 480
  const H = 180
  const base = H - 24
  const group = W / series.length
  const bar = Math.min(26, group / 3)
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolução mensal de receitas e despesas" className="h-auto w-full">
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--border)" />
        {series.map((p, i) => {
          const x = i * group + group / 2
          const hi = (p.income / max) * (base - 12)
          const he = (p.expense / max) * (base - 12)
          return (
            <g key={p.month}>
              <rect x={x - bar - 2} y={base - hi} width={bar} height={hi} rx="4" fill="var(--success)" opacity="0.85" />
              <rect x={x + 2} y={base - he} width={bar} height={he} rx="4" fill="var(--c-rose)" opacity="0.85" />
              <text x={x} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--text-muted)">{monthLabel(p.month)}</text>
            </g>
          )
        })}
      </svg>
      <figcaption className="mt-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ backgroundColor: 'var(--success)' }} />Receitas</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ backgroundColor: 'var(--c-rose)' }} />Despesas</span>
      </figcaption>
      <table className="sr-only">
        <caption>Receitas e despesas por mês</caption>
        <thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th></tr></thead>
        <tbody>{series.map((p) => <tr key={p.month}><td>{p.month}</td><td>{formatCents(p.income)}</td><td>{formatCents(p.expense)}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

/** Gastos por categoria: barras horizontais proporcionais. */
export function CategoryBars({ totals, categories }: { totals: CategoryTotal[]; categories: FinCategory[] }) {
  if (totals.length === 0) return <p className="text-sm text-muted">Nenhum lançamento neste mês.</p>
  const max = totals[0]?.total ?? 1
  const sum = totals.reduce((s, t) => s + t.total, 0)
  return (
    <ul className="space-y-3">
      {totals.map((t) => {
        const cat = categories.find((c) => c.id === t.categoryId)
        return (
          <li key={t.categoryId ?? 'none'}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-text">{cat?.name ?? 'Sem categoria'}</span>
              <span className="tabular-nums text-muted">{formatCents(t.total)} · {Math.round((t.total / sum) * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="presentation">
              <div className="h-full rounded-full" style={{ width: `${(t.total / max) * 100}%`, backgroundColor: cat ? categoryColorVar(cat.color) : 'var(--c-slate)' }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
