import { useState } from 'react'
import { ClipboardCheck, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { formatFullDate, isISODate } from '@/lib/dates'
import { usePageTitle } from '@/lib/usePageTitle'
import { useToday } from '@/lib/useToday'
import { cn } from '@/lib/utils'
import { EXAM_DISCLAIMER, EXAM_TEMPLATES, findExamTemplate, questionFromKey, questionKey, type ExamTemplate } from '../content/exam'
import { ConfirmDialog, PrivacyNote, SpEmpty } from '../components/common'
import { useExamEntries, useSpiritualActions } from '../hooks/useSpiritual'
import type { SpExamEntry } from '../types'

export function ExamPage() {
  usePageTitle('Exame de consciência')
  const [tab, setTab] = useState<'new' | 'history'>('new')
  return (
    <div className="space-y-6">
      <PageHeader title="Exame de consciência" description="Um momento de silêncio e verdade diante de Deus.">
        <Segmented label="Seção" value={tab} onChange={setTab} options={[{ value: 'new', label: 'Novo exame' }, { value: 'history', label: 'Histórico' }]} />
      </PageHeader>
      <PrivacyNote>
        Esta seção é totalmente privada: só você acessa estes registros. Eles não entram em estatísticas, no Dashboard, em recursos de IA nem em qualquer forma de compartilhamento. Guarde apenas o que quiser guardar.
      </PrivacyNote>
      {tab === 'new' ? <NewExam onSaved={() => setTab('history')} /> : <ExamHistory onNew={() => setTab('new')} />}
    </div>
  )
}

function NewExam({ onSaved }: { onSaved: () => void }) {
  const { today } = useToday()
  const actions = useSpiritualActions()
  const [template, setTemplate] = useState<ExamTemplate | null>(null)
  const [marked, setMarked] = useState<Set<string>>(new Set())
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState(today)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  if (!template) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">{EXAM_DISCLAIMER}</p>
        <ul className="grid gap-3 md:grid-cols-3">
          {EXAM_TEMPLATES.map((t) => (
            <li key={t.slug}>
              <button type="button" onClick={() => { setTemplate(t); setMarked(new Set()); setNotes('') }} className="card-surface card-interactive block h-full w-full rounded-xl border border-border bg-surface p-4 text-left">
                <span className="text-xs uppercase tracking-[0.14em] text-gold">{t.theme}</span>
                <span className="mt-1 block font-serif text-lg font-medium text-text">{t.title}</span>
                <span className="mt-1 block text-sm text-muted">{t.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  async function save() {
    if (!template) return
    if (!isISODate(date)) return setError('Informe uma data válida.')
    setError(undefined)
    setBusy(true)
    const saved = await actions.saveExam(null, { template_slug: template.slug, template_title: template.title, examined_on: date, marked: [...marked], notes })
    setBusy(false)
    if (saved) {
      actions.toast('Exame guardado em seu histórico privado.')
      setTemplate(null)
      onSaved()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-text">{template.title}</h2>
        <Button variant="ghost" onClick={() => setTemplate(null)}>Trocar roteiro</Button>
      </div>
      <p className="text-xs text-muted">Marque as perguntas que quiser levar à oração ou à confissão. Nada é obrigatório.</p>
      <div className="space-y-4">
        {template.sections.map((section, si) => (
          <Card key={section.title} className="space-y-3">
            <h3 className="font-serif text-lg text-text">{section.title}</h3>
            <ul className="space-y-2">
              {section.questions.map((q, qi) => {
                const key = questionKey(si, qi)
                const on = marked.has(key)
                return (
                  <li key={key}>
                    <label className={cn('flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors', on ? 'border-gold/50 bg-gold/10' : 'border-border hover:bg-surface-muted/50')}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setMarked((prev) => { const next = new Set(prev); if (on) next.delete(key); else next.add(key); return next })}
                        className="mt-0.5 size-4 accent-[var(--gold)]"
                      />
                      <span className="text-text">{q}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </Card>
        ))}
      </div>
      <Card className="space-y-4">
        <Field label="Observações pessoais (opcional)"><Textarea rows={6} maxLength={20000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Escreva somente o que desejar guardar." /></Field>
        <Field label="Data do exame"><Input type="date" className="max-w-48" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end"><Button onClick={() => void save()} loading={busy}>Guardar exame</Button></div>
      </Card>
    </div>
  )
}

function ExamHistory({ onNew }: { onNew: () => void }) {
  const query = useExamEntries()
  const actions = useSpiritualActions()
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<SpExamEntry | null>(null)
  const entry = (query.data ?? []).find((e) => e.id === openId) ?? null

  if (query.isPending) return <div className="flex justify-center py-12"><Spinner className="size-6" label="Carregando…" /></div>
  if (query.isError) return <Alert>Não foi possível carregar o histórico. Confira se a migração da Vida Espiritual foi aplicada.</Alert>
  if ((query.data ?? []).length === 0) {
    return <SpEmpty icon={ClipboardCheck} title="Nenhum exame guardado" text="Quando fizer um exame de consciência, você pode guardar aqui suas observações, com total privacidade."><Button onClick={onNew}>Fazer um exame</Button></SpEmpty>
  }
  return (
    <>
      <ul className="space-y-3">
        {(query.data ?? []).map((e) => (
          <li key={e.id}>
            <button type="button" onClick={() => setOpenId(e.id)} className="card-surface card-interactive block w-full rounded-xl border border-border bg-surface p-4 text-left">
              <span className="font-serif text-lg text-text">{e.template_title || 'Exame de consciência'}</span>
              <span className="block text-xs capitalize text-muted">{formatFullDate(e.examined_on)}</span>
              {e.notes && <span className="mt-1 line-clamp-2 block text-sm text-muted">{e.notes}</span>}
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={entry !== null} onClose={() => setOpenId(null)} title={entry?.template_title || 'Exame de consciência'} description={entry ? formatFullDate(entry.examined_on) : undefined} size="lg">
        {entry && <EntryView entry={entry} onDelete={() => { setOpenId(null); setConfirm(entry) }} onClose={() => setOpenId(null)} />}
      </Dialog>
      <ConfirmDialog open={confirm !== null} title="Excluir este exame?" message="O registro, com as observações e as perguntas marcadas, será removido definitivamente." onConfirm={() => (confirm ? actions.deleteExam(confirm.id) : undefined)} onClose={() => setConfirm(null)} />
    </>
  )
}

function EntryView({ entry, onDelete, onClose }: { entry: SpExamEntry; onDelete: () => void; onClose: () => void }) {
  const actions = useSpiritualActions()
  const template = entry.template_slug ? findExamTemplate(entry.template_slug) : undefined
  const [notes, setNotes] = useState(entry.notes)
  const [busy, setBusy] = useState(false)
  const questions = entry.marked.map((k) => (template ? questionFromKey(template, k) : null)).filter((q): q is string => q !== null)

  return (
    <div className="space-y-4">
      {questions.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-medium text-text">Perguntas marcadas</p>
          <ul className="list-inside list-disc space-y-1 text-sm text-muted">{questions.map((q) => <li key={q}>{q}</li>)}</ul>
        </div>
      )}
      <Field label="Observações"><Textarea rows={8} maxLength={20000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <div className="flex items-center justify-between border-t border-border pt-4">
        <Button variant="ghost" className="text-danger" onClick={onDelete}><Trash2 className="size-4" aria-hidden="true" />Excluir</Button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
          <Button
            loading={busy}
            disabled={notes === entry.notes}
            onClick={async () => {
              setBusy(true)
              const ok = await actions.saveExam(entry.id, { template_slug: entry.template_slug, template_title: entry.template_title, examined_on: entry.examined_on, marked: entry.marked, notes })
              setBusy(false)
              if (ok) { actions.toast('Observações salvas.'); onClose() }
            }}
          >
            Salvar
          </Button>
        </div>
      </div>
    </div>
  )
}
