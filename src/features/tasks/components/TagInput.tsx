import { forwardRef, useId, useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { inputClasses } from '@/components/ui/Input'
import { cn } from '@/lib/utils'

type Props = {
  value: string[]
  onChange: (value: string[]) => void
  suggestions: string[]
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/** Campo de etiquetas: Enter ou vírgula adiciona; Backspace remove a última. */
export const TagInput = forwardRef<HTMLInputElement, Props>(function TagInput(
  { value, onChange, suggestions, id, ...aria },
  ref,
) {
  const [text, setText] = useState('')
  const listId = useId()

  function commit(raw: string) {
    const name = raw.trim().replace(/^#/, '').slice(0, 40)
    setText('')
    if (!name || value.some((tag) => tag.toLowerCase() === name.toLowerCase())) return
    onChange([...value, name])
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit(text)
    } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className={cn(inputClasses, 'flex h-auto flex-wrap items-center gap-1.5 py-1.5')}>
      {value.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-surface-muted py-0.5 pl-2.5 pr-1 text-xs text-text">
          #{tag}
          <button
            type="button"
            aria-label={`Remover etiqueta ${tag}`}
            onClick={() => onChange(value.filter((t) => t !== tag))}
            className="rounded-full p-0.5 text-muted hover:text-text"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </span>
      ))}
      <input
        ref={ref}
        id={id}
        value={text}
        list={listId}
        placeholder={value.length === 0 ? 'Digite e pressione Enter' : ''}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => commit(text)}
        className="min-w-32 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted/70"
        {...aria}
      />
      <datalist id={listId}>
        {suggestions
          .filter((s) => !value.some((tag) => tag.toLowerCase() === s.toLowerCase()))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </div>
  )
})
