import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import { friendlyError } from '@/features/auth/services/authService'
import { usePageTitle } from '@/lib/usePageTitle'
import { initials } from '@/lib/utils'
import {
  useAvatarUrl,
  useProfile,
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from '../hooks/useProfile'
import { profileFormSchema, validateAvatarFile, type ProfileFormValues } from '../schemas/profileSchemas'

export function ProfilePage() {
  usePageTitle('Perfil')
  const { user } = useAuth()
  const { data: profile, isPending, isError } = useProfile()

  if (isPending) return <Spinner className="size-6" label="Carregando perfil…" />
  if (isError || !profile) return <Alert>Não foi possível carregar seu perfil. Tente recarregar a página.</Alert>

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Perfil" />
      <PhotoCard />
      <Card>
        <CardHeader title="Dados pessoais" />
        <NameForm initialName={profile.full_name} email={user?.email ?? ''} />
      </Card>
    </div>
  )
}

function PhotoCard() {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const { data: avatarUrl } = useAvatarUrl(profile?.avatar_path)
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = upload.isPending || remove.isPending

  async function onFileChosen(file: File | undefined) {
    if (!file) return
    const problem = validateAvatarFile(file)
    if (problem) {
      toast(problem, 'error')
      return
    }
    try {
      await upload.mutateAsync({ file, previousPath: profile?.avatar_path ?? null })
      toast('Foto atualizada.')
    } catch (error) {
      toast(friendlyError(error), 'error')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function onRemove() {
    try {
      await remove.mutateAsync(profile?.avatar_path ?? null)
      toast('Foto removida.')
    } catch (error) {
      toast(friendlyError(error), 'error')
    }
  }

  return (
    <Card>
      <CardHeader title="Foto de perfil" description="JPG, PNG ou WebP, até 2 MB." />
      <div className="flex items-center gap-4">
        <Avatar
          src={avatarUrl}
          name={profile?.full_name}
          fallback={initials(profile?.full_name, user?.email)}
          className="size-20 text-xl"
        />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => onFileChosen(event.target.files?.[0])}
          />
          <Button variant="secondary" loading={upload.isPending} disabled={busy} onClick={() => inputRef.current?.click()}>
            <Camera className="size-4" aria-hidden="true" />
            {profile?.avatar_path ? 'Trocar foto' : 'Enviar foto'}
          </Button>
          {profile?.avatar_path && (
            <Button variant="ghost" loading={remove.isPending} disabled={busy} onClick={onRemove}>
              <Trash2 className="size-4" aria-hidden="true" />
              Remover
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function NameForm({ initialName, email }: { initialName: string; email: string }) {
  const update = useUpdateProfile()
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { fullName: initialName },
  })

  const onSubmit = handleSubmit(async ({ fullName }) => {
    setFormError(null)
    try {
      const saved = await update.mutateAsync({ full_name: fullName })
      reset({ fullName: saved.full_name })
      toast('Perfil atualizado.')
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && <Alert>{formError}</Alert>}
      <Field label="Nome" error={errors.fullName?.message}>
        <Input autoComplete="name" {...register('fullName')} />
      </Field>
      <Field label="E-mail" hint="Para alterar o e-mail, acesse Configurações.">
        <Input value={email} readOnly disabled />
      </Field>
      <Button type="submit" loading={update.isPending} disabled={!isDirty}>
        Salvar alterações
      </Button>
    </form>
  )
}
