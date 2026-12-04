import { useId } from 'react'
import { ColorPicker, type CategoryColor } from '@/components/ui/ColorDot'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'

export type CategoryChoice = { choice: string; name: string; color: CategoryColor }
export const NO_CATEGORY: CategoryChoice = { choice: 'none', name: '', color: 'blue' }

type Props = { categories: { id: string; name: string }[]; value: CategoryChoice; onChange: (value: CategoryChoice) => void; error?: string }

/** Escolhe uma categoria existente ou cria uma nova na hora. */
export function CategoryPicker({ categories, value, onChange, error }: Props) {
  const id = useId()
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text">Categoria</label>
        <Select id={id} value={value.choice} onChange={(e) => onChange({ ...value, choice: e.target.value })}>
          <option value="none">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
          <option value="new">+ Nova categoria…</option>
        </Select>
      </div>
      {value.choice === 'new' && (
        <div className="space-y-3 rounded-lg bg-surface-muted/60 p-3">
          <div>
            <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium text-text">Nome da nova categoria</label>
            <Input id={`${id}-name`} autoComplete="off" maxLength={60} value={value.name} aria-invalid={error ? true : undefined} onChange={(e) => onChange({ ...value, name: e.target.value })} />
            {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
          </div>
          <ColorPicker value={value.color} onChange={(color) => onChange({ ...value, color })} />
        </div>
      )}
    </div>
  )
}

/** Devolve o id final da categoria (criando-a, se for nova) ou null; undefined se a criação falhou. */
export async function resolveCategory(
  value: CategoryChoice,
  create: (name: string, color: CategoryColor) => Promise<{ id: string } | null>,
): Promise<string | null | undefined> {
  if (value.choice === 'none') return null
  if (value.choice !== 'new') return value.choice
  const created = await create(value.name.trim(), value.color)
  return created ? created.id : undefined
}
