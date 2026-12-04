import { describe, expect, it } from 'vitest'
import { formToPayload, taskFormSchema, taskToForm } from './taskSchemas'

const valid = () => taskToForm(null, [], { title: 'Pagar conta' })

describe('taskFormSchema', () => {
  it('aceita tarefa simples', () => expect(taskFormSchema.safeParse(valid()).success).toBe(true))
  it('exige título', () => expect(taskFormSchema.safeParse({ ...valid(), title: '   ' }).success).toBe(false))
  it('hora exige data', () => expect(taskFormSchema.safeParse({ ...valid(), dueTime: '10:00' }).success).toBe(false))
  it('lembrete exige hora', () => {
    expect(taskFormSchema.safeParse({ ...valid(), dueDate: '2026-11-20', reminder: '10' }).success).toBe(false)
    expect(taskFormSchema.safeParse({ ...valid(), dueDate: '2026-11-20', dueTime: '10:00', reminder: '10' }).success).toBe(true)
  })
  it('repetição exige prazo', () => {
    const recurrence = { freq: 'daily' as const, interval: 1, weekdays: [], until: '' }
    expect(taskFormSchema.safeParse({ ...valid(), recurrence }).success).toBe(false)
    expect(taskFormSchema.safeParse({ ...valid(), dueDate: '2026-11-20', recurrence }).success).toBe(true)
  })
  it('categoria nova exige nome', () => {
    expect(taskFormSchema.safeParse({ ...valid(), categoryId: 'new', newCategoryName: '' }).success).toBe(false)
  })
})

describe('formToPayload', () => {
  it('limpa hora e lembrete quando não há data', () => {
    const payload = formToPayload({ ...valid(), dueTime: '10:00', reminder: '10' }, null, null)
    expect(payload.due_time).toBeNull()
    expect(payload.reminder_offset_minutes).toBeNull()
  })
  it('monta recorrência e conclusão', () => {
    const payload = formToPayload(
      { ...valid(), dueDate: '2026-11-20', status: 'done', recurrence: { freq: 'weekly', interval: 1, weekdays: [3, 1], until: '' } },
      'cat-1',
      null,
    )
    expect(payload.recurrence).toEqual({ freq: 'weekly', interval: 1, weekdays: [1, 3] })
    expect(payload.category_id).toBe('cat-1')
    expect(payload.completed_at).not.toBeNull()
  })
})
