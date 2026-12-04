import { z } from 'zod'

/** Widgets do dashboard, na ordem padrão. */
export const WIDGET_IDS = [
  'summary',
  'appointments',
  'tasks',
  'habits',
  'streaks',
  'goals',
  'projects',
  'finance',
  'quick-create',
] as const

export type WidgetId = (typeof WIDGET_IDS)[number]
export type WidgetState = { id: WidgetId; visible: boolean }
export type DashboardLayout = { version: 1; widgets: WidgetState[] }

export const DEFAULT_LAYOUT: DashboardLayout = {
  version: 1,
  widgets: WIDGET_IDS.map((id) => ({ id, visible: true })),
}

const storedSchema = z.object({
  widgets: z.array(z.object({ id: z.string(), visible: z.boolean() })),
})

function isWidgetId(value: string): value is WidgetId {
  return (WIDGET_IDS as readonly string[]).includes(value)
}

/**
 * Converte o JSON salvo no banco em um layout sempre válido:
 * ignora widgets desconhecidos e repetidos e acrescenta (visíveis, no fim)
 * os widgets novos que o usuário ainda não conhecia.
 */
export function normalizeLayout(raw: unknown): DashboardLayout {
  const parsed = storedSchema.safeParse(raw)
  const seen = new Set<WidgetId>()
  const widgets: WidgetState[] = []

  if (parsed.success) {
    for (const item of parsed.data.widgets) {
      if (isWidgetId(item.id) && !seen.has(item.id)) {
        seen.add(item.id)
        widgets.push({ id: item.id, visible: item.visible })
      }
    }
  }
  for (const id of WIDGET_IDS) {
    if (!seen.has(id)) widgets.push({ id, visible: true })
  }
  return { version: 1, widgets }
}

/** Move um widget uma posição para cima (-1) ou para baixo (+1). */
export function moveWidget(layout: DashboardLayout, id: WidgetId, direction: -1 | 1): DashboardLayout {
  const from = layout.widgets.findIndex((widget) => widget.id === id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= layout.widgets.length) return layout
  const widgets = [...layout.widgets]
  const [moved] = widgets.splice(from, 1)
  if (!moved) return layout
  widgets.splice(to, 0, moved)
  return { ...layout, widgets }
}

export function setWidgetVisible(layout: DashboardLayout, id: WidgetId, visible: boolean): DashboardLayout {
  return {
    ...layout,
    widgets: layout.widgets.map((widget) => (widget.id === id ? { ...widget, visible } : widget)),
  }
}
