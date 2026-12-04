import { describe, expect, it } from 'vitest'
import { budgetState, byCategory, missingRecurring, monthlySeries, parseMoney, pctChange, savingsProgress, summarize, toCents } from './financeStats'

const tx = (type: 'income' | 'expense', amount: number, tx_date: string, category_id: string | null = null) => ({ type, amount, tx_date, category_id })

describe('parseMoney', () => {
  it('entende formatos brasileiros e simples', () => {
    expect(parseMoney('1.234,56')).toBe(1234.56)
    expect(parseMoney('R$ 10,5')).toBe(10.5)
    expect(parseMoney('12.5')).toBe(12.5)
    expect(parseMoney('1.234')).toBe(1234)
    expect(parseMoney('2.500.000,00')).toBe(2500000)
    expect(parseMoney('99')).toBe(99)
  })
  it('rejeita vazio, texto, zero e negativo', () => {
    for (const bad of ['', 'abc', '0', '0,00', '-5', '1,2,3x']) expect(parseMoney(bad)).toBeNull()
  })
})

describe('somas em centavos', () => {
  it('evita erro de ponto flutuante', () => {
    const s = summarize([tx('expense', 0.1, '2026-11-01'), tx('expense', 0.2, '2026-11-02')], '2026-11')
    expect(s.expense).toBe(30)
    expect(toCents(19.99)).toBe(1999)
  })
  it('resume apenas o mês pedido', () => {
    const txs = [tx('income', 5000, '2026-11-05'), tx('expense', 1200.5, '2026-11-10'), tx('expense', 99, '2026-10-30')]
    expect(summarize(txs, '2026-11')).toEqual({ income: 500000, expense: 120050, balance: 379950 })
  })
  it('agrupa despesas por categoria em ordem decrescente', () => {
    const txs = [tx('expense', 10, '2026-11-01', 'a'), tx('expense', 30, '2026-11-02', 'b'), tx('expense', 5, '2026-11-03', 'a'), tx('income', 99, '2026-11-03', 'a'), tx('expense', 7, '2026-11-04')]
    expect(byCategory(txs, '2026-11', 'expense')).toEqual([
      { categoryId: 'b', total: 3000 }, { categoryId: 'a', total: 1500 }, { categoryId: null, total: 700 },
    ])
  })
})

describe('série mensal e comparações', () => {
  it('gera os últimos meses atravessando o ano', () => {
    const series = monthlySeries([tx('income', 100, '2026-01-10')], '2026-02', 4)
    expect(series.map((p) => p.month)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
    expect(series[2]?.income).toBe(10000)
  })
  it('variação percentual', () => {
    expect(pctChange(150, 100)).toBe(50)
    expect(pctChange(50, 100)).toBe(-50)
    expect(pctChange(10, 0)).toBeNull()
  })
})

describe('orçamento e metas de economia', () => {
  it('estados do orçamento', () => {
    expect(budgetState(30000, 500).state).toBe('ok')
    expect(budgetState(40000, 500).percent).toBe(80)
    expect(budgetState(40000, 500)).toMatchObject({ state: 'warning' })
    expect(budgetState(50000, 500).state).toBe('over')
  })
  it('progresso da meta soma aportes e retiradas', () => {
    expect(savingsProgress(1000, [{ amount: 300 }, { amount: 250.5 }, { amount: -50.5 }])).toEqual({ saved: 50000, target: 100000, percent: 50 })
    expect(savingsProgress(100, [{ amount: 500 }]).percent).toBe(100)
  })
})

describe('lançamentos recorrentes', () => {
  const rule = { id: 'r1', frequency: 'monthly' as const, start_date: '2026-09-15', end_date: null, active: true }
  it('gera os meses que faltam e não repete os existentes', () => {
    const out = missingRecurring([rule], [{ recurring_id: 'r1', tx_date: '2026-10-15' }], '2026-11-20')
    expect(out.map((o) => o.date)).toEqual(['2026-09-15', '2026-11-15'])
  })
  it('respeita data final e regras inativas', () => {
    expect(missingRecurring([{ ...rule, end_date: '2026-09-30' }], [], '2026-11-20').map((o) => o.date)).toEqual(['2026-09-15'])
    expect(missingRecurring([{ ...rule, active: false }], [], '2026-11-20')).toEqual([])
  })
  it('não gera datas futuras', () => {
    expect(missingRecurring([{ ...rule, start_date: '2026-12-01' }], [], '2026-11-20')).toEqual([])
  })
})
