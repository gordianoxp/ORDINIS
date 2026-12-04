import { describe, expect, it } from 'vitest'
import { countByView, filterTasks, groupByCategory, normalize, sortTasks } from './taskFilters'
import type { Category, Task } from '../types'

const base: Task = {
  id: '1', user_id: 'u', title: 'Tarefa', description: '', status: 'todo', priority: 'medium',
  due_date: null, due_time: null, category_id: null, recurrence: null, reminder_offset_minutes: null, goal_id: null, project_id: null,
  completed_at: null, deleted_at: null, created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z',
}
const t = (over: Partial<Task>): Task => ({ ...base, ...over })
const TODAY = '2026-11-20'

const tasks = [
  t({ id: 'a', title: 'Hoje A', due_date: TODAY }),
  t({ id: 'b', title: 'Atrasada', due_date: '2026-11-10' }),
  t({ id: 'c', title: 'Futura', due_date: '2026-12-01' }),
  t({ id: 'd', title: 'Sem prazo' }),
  t({ id: 'e', title: 'Feita', status: 'done', completed_at: '2026-11-19T10:00:00Z', due_date: TODAY }),
]

describe('filterTasks', () => {
  const run = (view: Parameters<typeof filterTasks>[1]['view'], extra: Partial<Parameters<typeof filterTasks>[1]> = {}) =>
    filterTasks(tasks, { view, today: TODAY, categoryId: 'all', query: '', ...extra }).map((x) => x.id)

  it('todas = abertas', () => expect(run('all')).toEqual(['a', 'b', 'c', 'd']))
  it('hoje', () => expect(run('today')).toEqual(['a']))
  it('próximas', () => expect(run('upcoming')).toEqual(['c']))
  it('atrasadas', () => expect(run('overdue')).toEqual(['b']))
  it('concluídas', () => expect(run('done')).toEqual(['e']))
  it('busca ignora acentos e maiúsculas', () => expect(run('all', { query: 'ATRASADA' })).toEqual(['b']))
  it('filtra por categoria', () => {
    const list = [t({ id: 'x', category_id: 'c1' }), t({ id: 'y' })]
    expect(filterTasks(list, { view: 'all', today: TODAY, categoryId: 'c1', query: '' }).map((i) => i.id)).toEqual(['x'])
    expect(filterTasks(list, { view: 'all', today: TODAY, categoryId: 'none', query: '' }).map((i) => i.id)).toEqual(['y'])
  })
})

describe('sortTasks', () => {
  it('prazo mais próximo primeiro, sem prazo no fim', () => {
    expect(sortTasks(tasks.filter((x) => x.status !== 'done')).map((x) => x.id)).toEqual(['b', 'a', 'c', 'd'])
  })
  it('na mesma data, hora antes e prioridade alta antes', () => {
    const list = [
      t({ id: 'low', due_date: TODAY, priority: 'low' }),
      t({ id: 'high', due_date: TODAY, priority: 'high' }),
      t({ id: 'early', due_date: TODAY, due_time: '08:00', priority: 'low' }),
    ]
    expect(sortTasks(list).map((x) => x.id)).toEqual(['early', 'high', 'low'])
  })
})

describe('countByView / groupByCategory / normalize', () => {
  it('conta por visão', () => {
    expect(countByView(tasks, TODAY)).toMatchObject({ all: 4, today: 1, upcoming: 1, overdue: 1, done: 1 })
  })
  it('agrupa e deixa "sem categoria" por último', () => {
    const cats: Category[] = [{ id: 'c1', user_id: 'u', scope: 'task', name: 'Casa', color: 'blue', created_at: '', updated_at: '' }]
    const groups = groupByCategory([t({ id: '1', category_id: 'c1' }), t({ id: '2' })], cats)
    expect(groups.map((g) => g.category?.name ?? null)).toEqual(['Casa', null])
  })
  it('normalize remove acentos', () => expect(normalize('Ação Rápida')).toBe('acao rapida'))
})
