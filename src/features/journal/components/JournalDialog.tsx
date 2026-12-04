import { useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { useToast } from '@/components/shared/Toast'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { TagInput } from '@/features/tasks/components/TagInput'
import { isISODate } from '@/lib/dates'
import { useToday } from '@/lib/useToday'
import { useImageUrl, useJournalActions, useJournalEntries, useJournalImages } from '../hooks/useJournal'
import { allTags } from '../lib/journalLib'
import type { JournalEntry, JournalImage } from '../types'

type Props = { open: boolean; entry?: JournalEntry | null; defaultDate?: string; onClose: () => void }

export function JournalDialog({ open, entry = null, defaultDate, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={entry ? 'Editar registro' : 'Novo registro'} size="lg">
      <Form entry={entry} defaultDate={defaultDate} onClose={onClose} />
    </Dialog>
  )
}

function Thumb({ image, onRemove }: { image: JournalImage; onRemove: () => void }) {
  const { data: url } = useImageUrl(image.path)
  return (
    <li className="relative">
      {url ? <img src={url} alt={image.name || 'Imagem do registro'} className="size-24 rounded-lg object-cover" /> : <div className="size-24 rounded-lg bg-surface-muted" />}
      <IconButton label={`Remover imagem ${image.name}`} className="absolute -right-2 -top-2 size-7 rounded-full border border-border bg-surface" onClick={onRemove}><X className="size-3.5" aria-hidden="true" /></IconButton>
    </li>
  )
}

function Form({ entry, defaultDate, onClose }: { entry: JournalEntry | null; defaultDate?: string; onClose: () => void }) {
  const { today } = useToday()
  const { toast } = useToast()
  const actions = useJournalActions()
  const suggestions = allTags(useJournalEntries().data ?? [])
  const images = useJournalImages(entry?.id)
  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry?.entry_date ?? defaultDate ?? today)
  const [body, setBody] = useState(entry?.body ?? '')
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [])
  const [pending, setPending] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const fileRef = useRef<HTMLInputElement>(null)

  async function addFiles(list: FileList | null) {
    const files = [...(list ?? [])]
    if (fileRef.current) fileRef.current.value = ''
    if (files.length === 0) return
    if (entry) await actions.uploadImages(entry.id, files)
    else setPending((p) => [...p, ...files])
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isISODate(date)) return setError('Informe uma data válida.')
    if (!title.trim() && !body.trim()) return setError('Escreva um título ou um texto.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.save(entry, { title: title.trim(), body, entry_date: date, tags })
    if (saved && pending.length > 0) await actions.uploadImages(saved.id, pending)
    setBusy(false)
    if (saved) {
      toast('Registro salvo.')
      onClose()
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field label="Título"><Input autoFocus autoComplete="off" placeholder="Opcional" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Texto"><Textarea rows={12} placeholder="Escreva com calma…" maxLength={100000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
      <div>
        <label htmlFor="journal-tags" className="mb-1.5 block text-sm font-medium text-text">Etiquetas</label>
        <TagInput id="journal-tags" value={tags} onChange={setTags} suggestions={suggestions} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Imagens</p>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void addFiles(e.target.files)} />
        <ul className="mb-3 flex flex-wrap gap-3">
          {(images.data ?? []).map((img) => <Thumb key={img.id} image={img} onRemove={() => void actions.removeImage(img)} />)}
          {pending.map((file, i) => (
            <li key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm text-text">
              {file.name}
              <button type="button" aria-label={`Remover ${file.name}`} onClick={() => setPending((p) => p.filter((_, j) => j !== i))} className="text-muted hover:text-text"><X className="size-3.5" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}><ImagePlus className="size-4" aria-hidden="true" />Adicionar imagens</Button>
        <p className="mt-1.5 text-xs text-muted">JPG, PNG, WebP ou GIF, até 5 MB cada. Só você vê as imagens.</p>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        {entry ? <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={async () => { if (await actions.remove(entry)) onClose() }}>Excluir</Button> : <span />}
        <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></div>
      </div>
    </form>
  )
}
