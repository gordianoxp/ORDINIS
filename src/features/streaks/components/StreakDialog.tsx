import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { WeekdayPicker } from '@/components/shared/WeekdayPicker'
import { Button } from '@/components/ui/Button'
import { ColorPicker, STREAK_COLORS } from '@/components/ui/ColorDot'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useToday } from '@/lib/useToday'
import { scheduleFor } from '../lib/streakLogic'
import { formToStreakPayload, GOAL_PRESETS, streakFormSchema, streakToForm, type StreakFormValues } from '../schemas/streakSchemas'
import { useStreakActions, type StreakItem } from '../hooks/useStreaks'
import { EmojiPicker } from './EmojiPicker'

type Props = { open: boolean; item?: StreakItem | null; preset?: Partial<StreakFormValues>; onClose: () => void; onSaved?: (id: string) => void }

export function StreakDialog({ open, item = null, preset, onClose, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={item ? 'Editar constância' : 'Criar constância'} description="Escolha o que você quer manter com regularidade." size="lg">
      <Form item={item} preset={preset} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  )
}

function Form({ item, preset, onClose, onSaved }: { item: StreakItem | null; preset?: Partial<StreakFormValues>; onClose: () => void; onSaved?: (id: string) => void }) {
  const { today, weekStartsOn } = useToday()
  const actions = useStreakActions()
  const current = item ? scheduleFor(today, item.schedules) : null
  const initial = streakToForm(item?.streak ?? null, current, today, preset)

  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<StreakFormValues>({
    resolver: zodResolver(streakFormSchema),
    defaultValues: initial,
  })
  const frequency = watch('frequency')
  const weekdays = watch('weekdays')
  const goalChoice = watch('goalChoice')

  const scheduleChanged =
    !!item && !!current && (frequency !== current.frequency || (frequency === 'weekdays' && [...weekdays].sort().join() !== [...current.weekdays].sort().join()))

  const onSubmit = handleSubmit(async (values) => {
    const payload = formToStreakPayload(values)
    const wd = values.frequency === 'weekdays' ? [...new Set(values.weekdays)].sort((a, b) => a - b) : []
    if (!item) {
      const created = await actions.create(payload, values.frequency, wd)
      if (created) {
        onSaved?.(created.id)
        onClose()
      }
      return
    }
    const ok = await actions.update(item, payload, { changed: scheduleChanged, effectiveFrom: values.effectiveFrom, frequency: values.frequency, weekdays: wd })
    if (ok) onClose()
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Nome" error={errors.name?.message}>
        <Input autoFocus autoComplete="off" placeholder="Ex.: Leitura diária" {...register('name')} />
      </Field>
      <Field label="Descrição" error={errors.description?.message}>
        <Textarea rows={2} placeholder="Opcional" {...register('description')} />
      </Field>

      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Emoji</p>
        <Controller control={control} name="emoji" render={({ field }) => <EmojiPicker value={field.value} onChange={field.onChange} error={errors.emoji?.message} />} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Cor</p>
        <Controller control={control} name="color" render={({ field }) => <ColorPicker colors={STREAK_COLORS} value={field.value} onChange={field.onChange} />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data de início" error={errors.startDate?.message}>
          <Input type="date" {...register('startDate')} />
        </Field>
        <Field label="Meta de dias" hint="Opcional.">
          <Select {...register('goalChoice')}>
            <option value="none">Sem meta</option>
            {GOAL_PRESETS.map((n) => (
              <option key={n} value={n}>
                {n} dias
              </option>
            ))}
            <option value="custom">Personalizada…</option>
          </Select>
        </Field>
        {goalChoice === 'custom' && (
          <Field label="Quantos dias?" error={errors.goalCustom?.message}>
            <Input type="number" min={1} max={3650} inputMode="numeric" {...register('goalCustom')} />
          </Field>
        )}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Frequência</p>
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => (
            <Segmented label="Frequência" value={field.value} onChange={field.onChange} options={[{ value: 'daily', label: 'Todos os dias' }, { value: 'weekdays', label: 'Dias específicos' }]} />
          )}
        />
      </div>
      {frequency === 'weekdays' && (
        <div>
          <Controller control={control} name="weekdays" render={({ field }) => <WeekdayPicker legend="Em quais dias?" value={field.value} onChange={field.onChange} weekStartsOn={weekStartsOn} />} />
          {errors.weekdays?.message && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.weekdays.message}</p>}
        </div>
      )}
      {scheduleChanged && (
        <div className="rounded-lg bg-surface-muted/70 p-3">
          <Field label="A nova frequência vale a partir de" error={errors.effectiveFrom?.message} hint="O histórico anterior continua sendo avaliado pela frequência antiga.">
            <Input type="date" className="w-48" {...register('effectiveFrom')} />
          </Field>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {item ? 'Salvar' : 'Criar constância'}
        </Button>
      </div>
    </form>
  )
}
