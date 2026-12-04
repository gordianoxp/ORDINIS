import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { WeekdayPicker } from '@/components/shared/WeekdayPicker'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Textarea } from '@/components/ui/Textarea'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { todayIn } from '@/lib/zoned'
import { useHabitActions } from '../hooks/useHabits'
import { formToHabitPayload, habitFormSchema, habitToForm, type HabitFormValues } from '../schemas/habitSchemas'
import type { Habit } from '../types'

type Props = { open: boolean; habit?: Habit | null; onClose: () => void; onSaved?: (habit: Habit) => void }

export function HabitDialog({ open, habit = null, onClose, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={habit ? 'Editar hábito' : 'Novo hábito'}>
      <HabitForm habit={habit} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  )
}

function HabitForm({ habit, onClose, onSaved }: { habit: Habit | null; onClose: () => void; onSaved?: (habit: Habit) => void }) {
  const { data: profile } = useProfile()
  const actions = useHabitActions()
  const today = todayIn(safeTimezone(profile?.timezone))

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<HabitFormValues>({ resolver: zodResolver(habitFormSchema), defaultValues: habitToForm(habit, today) })

  const frequency = watch('frequency')

  const onSubmit = handleSubmit(async (values) => {
    const saved = await actions.save(habit, formToHabitPayload(values))
    if (saved) {
      onSaved?.(saved)
      onClose()
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Nome" error={errors.name?.message}>
        <Input autoFocus autoComplete="off" placeholder="Ex.: Ler por 20 minutos" {...register('name')} />
      </Field>

      <Field label="Descrição" error={errors.description?.message}>
        <Textarea rows={2} placeholder="Por que esse hábito importa para você? (opcional)" {...register('description')} />
      </Field>

      <div>
        <p className="mb-1.5 text-sm font-medium text-text">Frequência</p>
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => (
            <Segmented
              label="Frequência"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'daily', label: 'Todos os dias' },
                { value: 'weekdays', label: 'Dias da semana' },
                { value: 'weekly', label: 'Vezes por semana' },
              ]}
            />
          )}
        />
      </div>

      {frequency === 'weekdays' && (
        <div>
          <Controller
            control={control}
            name="weekdays"
            render={({ field }) => (
              <WeekdayPicker legend="Em quais dias?" value={field.value} onChange={field.onChange} weekStartsOn={profile?.week_starts_on ?? 0} />
            )}
          />
          {errors.weekdays?.message && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.weekdays.message}</p>}
        </div>
      )}

      {frequency === 'weekly' && (
        <Field label="Quantos dias por semana?" hint="Você escolhe os dias; vale qualquer um." error={errors.weeklyTarget?.message}>
          <Input type="number" min={1} max={7} inputMode="numeric" className="w-28" {...register('weeklyTarget', { valueAsNumber: true })} />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Meta por dia" hint="Quantas vezes (ou unidades) contam como concluído." error={errors.dailyTarget?.message}>
          <Input type="number" min={1} inputMode="numeric" {...register('dailyTarget', { valueAsNumber: true })} />
        </Field>
        <Field label="Unidade" hint="Opcional. Ex.: copos, páginas." error={errors.unit?.message}>
          <Input autoComplete="off" maxLength={20} {...register('unit')} />
        </Field>
        <Field label="Horário" hint="Opcional. Aparece no calendário." error={errors.timeOfDay?.message}>
          <Input type="time" {...register('timeOfDay')} />
        </Field>
        <Field label="Começa em" error={errors.startDate?.message}>
          <Input type="date" {...register('startDate')} />
        </Field>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {habit ? 'Salvar' : 'Criar hábito'}
        </Button>
      </div>
    </form>
  )
}
