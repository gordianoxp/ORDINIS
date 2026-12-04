import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/shared/Toast'
import { friendlyError } from '@/features/auth/services/authService'
import { useUpdateProfile } from '@/features/profile/hooks/useProfile'
import { preferencesFormSchema, type PreferencesFormValues } from '@/features/profile/schemas/profileSchemas'
import type { Profile } from '@/features/profile/services/profileService'

function listTimezones(current: string): string[] {
  let zones: string[] = []
  try {
    zones = Intl.supportedValuesOf('timeZone')
  } catch {
    zones = ['America/Sao_Paulo', 'America/Bahia', 'America/Manaus', 'America/Fortaleza', 'UTC']
  }
  return zones.includes(current) ? zones : [current, ...zones]
}

export function PreferencesCard({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const zones = useMemo(() => listTimezones(profile.timezone), [profile.timezone])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesFormSchema),
    defaultValues: {
      theme: profile.theme,
      timezone: profile.timezone,
      weekStartsOn: String(profile.week_starts_on) as '0' | '1',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const saved = await update.mutateAsync({
        theme: values.theme,
        timezone: values.timezone,
        week_starts_on: Number(values.weekStartsOn) as 0 | 1,
      })
      reset({
        theme: saved.theme,
        timezone: saved.timezone,
        weekStartsOn: String(saved.week_starts_on) as '0' | '1',
      })
      toast('Preferências salvas.')
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <Card>
      <CardHeader title="Preferências" description="Valem para todos os seus dispositivos." />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Field label="Tema" error={errors.theme?.message}>
          <Select {...register('theme')}>
            <option value="system">Seguir o sistema</option>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </Select>
        </Field>
        <Field label="Fuso horário" error={errors.timezone?.message}>
          <Select {...register('timezone')}>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="A semana começa em" error={errors.weekStartsOn?.message}>
          <Select {...register('weekStartsOn')}>
            <option value="0">Domingo</option>
            <option value="1">Segunda-feira</option>
          </Select>
        </Field>
        <Button type="submit" loading={update.isPending} disabled={!isDirty}>
          Salvar preferências
        </Button>
      </form>
    </Card>
  )
}
