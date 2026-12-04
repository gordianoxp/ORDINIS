import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { COLOR_LABEL, CATEGORY_COLORS, ColorDot, ColorPicker, type CategoryColor } from '@/components/ui/ColorDot'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useCategories, useCategoryActions } from '../hooks/useTasks'
import type { Category } from '../types'

export function CategoryManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Categorias" description="Organize suas tarefas por assunto.">
      <Manager />
    </Dialog>
  )
}

function Manager() {
  const { data: categories = [] } = useCategories()
  const actions = useCategoryActions()
  const [name, setName] = useState('')
  const [color, setColor] = useState<CategoryColor>('blue')
  const [busy, setBusy] = useState(false)

  async function add() {
    if (!name.trim()) return
    setBusy(true)
    const created = await actions.create(name, color)
    if (created) setName('')
    setBusy(false)
  }

  return (
    <div className="space-y-5">
      {categories.length === 0 ? (
        <p className="text-sm text-muted">Você ainda não criou categorias.</p>
      ) : (
        <ul className="space-y-2">
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} actions={actions} />
          ))}
        </ul>
      )}

      <form
        className="space-y-3 border-t border-border pt-4"
        onSubmit={(event) => {
          event.preventDefault()
          void add()
        }}
      >
        <label htmlFor="new-category" className="block text-sm font-medium text-text">
          Nova categoria
        </label>
        <div className="flex gap-2">
          <Input id="new-category" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <Button type="submit" loading={busy} disabled={!name.trim()}>
            Adicionar
          </Button>
        </div>
        <ColorPicker value={color} onChange={setColor} />
      </form>
    </div>
  )
}

function CategoryRow({ category, actions }: { category: Category; actions: ReturnType<typeof useCategoryActions> }) {
  const [name, setName] = useState(category.name)
  const [confirming, setConfirming] = useState(false)

  async function saveName() {
    const trimmed = name.trim()
    if (!trimmed || trimmed === category.name) {
      setName(category.name)
      return
    }
    const updated = await actions.update(category.id, { name: trimmed })
    if (!updated) setName(category.name)
  }

  return (
    <li className="flex items-center gap-2">
      <ColorDot color={category.color} className="ml-1" />
      <Input
        aria-label={`Nome da categoria ${category.name}`}
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        onBlur={saveName}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <Select
        aria-label={`Cor da categoria ${category.name}`}
        className="w-32 shrink-0"
        value={category.color}
        onChange={(e) => void actions.update(category.id, { color: e.target.value as CategoryColor })}
      >
        {CATEGORY_COLORS.map((c) => (
          <option key={c} value={c}>
            {COLOR_LABEL[c]}
          </option>
        ))}
      </Select>
      {confirming ? (
        <Button variant="danger" className="shrink-0" onClick={() => void actions.remove(category.id)}>
          Confirmar
        </Button>
      ) : (
        <IconButton label={`Excluir categoria ${category.name}`} onClick={() => setConfirming(true)}>
          <Trash2 className="size-4" aria-hidden="true" />
        </IconButton>
      )}
    </li>
  )
}
