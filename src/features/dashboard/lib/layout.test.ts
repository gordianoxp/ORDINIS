import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT, WIDGET_IDS, moveWidget, normalizeLayout, setWidgetVisible } from './layout'

describe('normalizeLayout', () => {
  it('usa o padrão quando não há nada salvo', () => {
    expect(normalizeLayout({})).toEqual(DEFAULT_LAYOUT)
    expect(normalizeLayout(null)).toEqual(DEFAULT_LAYOUT)
    expect(normalizeLayout('lixo')).toEqual(DEFAULT_LAYOUT)
  })

  it('preserva ordem e visibilidade salvas e acrescenta os widgets que faltam', () => {
    const result = normalizeLayout({
      widgets: [
        { id: 'finance', visible: false },
        { id: 'tasks', visible: true },
      ],
    })
    expect(result.widgets[0]).toEqual({ id: 'finance', visible: false })
    expect(result.widgets[1]).toEqual({ id: 'tasks', visible: true })
    expect(result.widgets).toHaveLength(WIDGET_IDS.length)
    expect(result.widgets.slice(2).every((w) => w.visible)).toBe(true)
  })

  it('descarta widgets desconhecidos e repetidos', () => {
    const result = normalizeLayout({
      widgets: [
        { id: 'inexistente', visible: true },
        { id: 'tasks', visible: false },
        { id: 'tasks', visible: true },
      ],
    })
    expect(result.widgets.filter((w) => w.id === 'tasks')).toEqual([{ id: 'tasks', visible: false }])
    expect(result.widgets).toHaveLength(WIDGET_IDS.length)
  })
})

describe('moveWidget', () => {
  it('troca a posição com o vizinho', () => {
    const moved = moveWidget(DEFAULT_LAYOUT, 'tasks', -1)
    expect(moved.widgets[1]?.id).toBe('tasks')
    expect(moved.widgets[2]?.id).toBe('appointments')
  })
  it('não ultrapassa o início nem o fim', () => {
    expect(moveWidget(DEFAULT_LAYOUT, 'summary', -1)).toBe(DEFAULT_LAYOUT)
    expect(moveWidget(DEFAULT_LAYOUT, 'quick-create', 1)).toBe(DEFAULT_LAYOUT)
  })
  it('não altera o layout original', () => {
    const before = JSON.stringify(DEFAULT_LAYOUT)
    moveWidget(DEFAULT_LAYOUT, 'goals', 1)
    expect(JSON.stringify(DEFAULT_LAYOUT)).toBe(before)
  })
})

describe('setWidgetVisible', () => {
  it('oculta e volta a mostrar', () => {
    const hidden = setWidgetVisible(DEFAULT_LAYOUT, 'habits', false)
    expect(hidden.widgets.find((w) => w.id === 'habits')?.visible).toBe(false)
    const shown = setWidgetVisible(hidden, 'habits', true)
    expect(shown.widgets.find((w) => w.id === 'habits')?.visible).toBe(true)
  })
})
