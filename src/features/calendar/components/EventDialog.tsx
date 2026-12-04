import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { RecurrenceField } from '@/components/shared/RecurrenceField'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { REMINDER_OPTIONS } from '@/features/reminders/options'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { useEventActions } from '../hooks/useEvents'
import { eventFormSchema, eventToForm, formToEventPayload, type EventDefaults, type EventFormValues } from '../schemas/eventSchemas'
import type { CalendarEvent } from '../types'

type Props = {
  open: boolean
  event?: CalendarEvent | null
  defaults: EventDefaults
  onClose: () => void
}

export function EventDialog({ open, event = null, defaults, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={event ? 'Editar evento' : 'Novo evento'} size="lg">
      <EventForm event={event} defaults={defaults} onClose={onClose} />
    </Dialog>
  )
}

function EventForm({ event, defaults, onClose }: { event: CalendarEvent | null; defaults: EventDefaults; onClose: () => void }) {
  const { data: profile } = useProfile()
  const timeZone = safeTimezone(profile?.timezone)
  const actions = useEventActions()

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues: eventToForm(event, timeZone, defaults) })

  const allDay = watch('allDay')

  const onSubmit = handleSubmit(async (values) => {
    const saved = await actions.save(event, formToEventPayload(values, timeZone))
    if (saved) onClose()
  })

  async function onDelete() {
    if (!event) return
    if (await actions.remove(event)) onClose()
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Título" error={errors.title?.message}>
        <Input autoFocus autoComplete="off" placeholder="Nome do compromisso" {...register('title')} />
      </Field>

      <label className="flex items-center gap-2.5 text-sm text-text">
        <input type="checkbox" className="size-4 accent-[var(--primary)]" {...register('allDay')} />
        Dia inteiro
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início" error={errors.startDate?.message}>
          <Input type="date" {...register('startDate')} />
        </Field>
        {!allDay && (
          <Field label="Hora de início" error={errors.startTime?.message}>
            <Input type="time" {...register('startTime')} />
          </Field>
        )}
        <Field label="Término" error={errors.endDate?.message}>
          <Input type="date" {...register('endDate')} />
        </Field>
        {!allDay && (
          <Field label="Hora de término" error={errors.endTime?.message}>
            <Input type="time" {...register('endTime')} />
          </Field>
        )}
      </div>

      <Field label="Local" error={errors.location?.message}>
        <Input autoComplete="off" placeholder="Opcional" {...register('location')} />
      </Field>

      <Field label="Descrição" error={errors.description?.message}>
        <Textarea placeholder="Opcional" {...register('description')} />
      </Field>

      {!allDay && (
        <Field label="Lembrete" hint="Os lembretes aparecem enquanto o Ordinis estiver aberto.">
          <Select {...register('reminder')}>
            {REMINDER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div>
        <Controller
          control={control}
          name="recurrence"
          render={({ field }) => (
            <RecurrenceField
              value={field.value}
              onChange={field.onChange}
              weekStartsOn={profile?.week_starts_on ?? 0}
              freqError={errors.recurrence?.freq?.message}
              intervalError={errors.recurrence?.interval?.message}
              untilError={errors.recurrence?.until?.message ?? (typeof errors.recurrence?.message === 'string' ? errors.recurrence.message : undefined)}
            />
          )}
        />
        {event && event.recurrence != null && (
          <p className="mt-2 text-xs text-muted">Alterações valem para todas as ocorrências da série.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        {event ? (
          <Button variant="ghost" className="text-danger hover:bg-danger-bg" onClick={onDelete} disabled={isSubmitting}>
            Excluir
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {event ? 'Salvar' : 'Criar evento'}
          </Button>
        </div>
      </div>
    </form>
  )
}
