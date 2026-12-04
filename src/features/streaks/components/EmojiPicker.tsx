import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'

const EMOJIS = ['🔥', '📖', '🙏', '✝️', '📿', '🎹', '🎸', '🏊', '🏋️', '🏃', '🚴', '🧘', '🚶', '✍️', '📝', '🎓', '🧠', '💻', '🎨', '🌱', '💧', '🍎', '😴', '🧹', '🗣️', '⏰', '🌅', '☕', '⭐', '🏆', '🕊️', '❤️']

/** Escolha de emoji: grade de sugestões ou qualquer emoji digitado pelo usuário. */
export function EmojiPicker({ value, onChange, error }: { value: string; onChange: (emoji: string) => void; error?: string }) {
  return (
    <div>
      <div role="radiogroup" aria-label="Emoji" className="flex flex-wrap gap-1.5">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            role="radio"
            aria-checked={value === emoji}
            aria-label={`Emoji ${emoji}`}
            onClick={() => onChange(emoji)}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg border text-xl transition-colors',
              value === emoji ? 'border-primary bg-accent-soft' : 'border-transparent hover:bg-surface-muted',
            )}
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm text-muted">
        <label htmlFor="emoji-custom">Ou digite o seu:</label>
        <Input id="emoji-custom" className="w-24 text-center text-lg" value={value} maxLength={16} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} />
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  )
}
