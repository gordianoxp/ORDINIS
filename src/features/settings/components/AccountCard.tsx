import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/shared/Toast'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  changeEmailSchema,
  resetPasswordSchema,
  type ChangeEmailValues,
  type ResetPasswordValues,
} from '@/features/auth/schemas/authSchemas'
import {
  deleteAccount,
  friendlyError,
  signOut,
  updateEmail,
  updatePassword,
} from '@/features/auth/services/authService'

export function AccountCard() {
  return (
    <div className="space-y-6">
      <ChangeEmailCard />
      <ChangePasswordCard />
      <SessionsCard />
      <DeleteAccountCard />
    </div>
  )
}

function ChangeEmailCard() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangeEmailValues>({ resolver: zodResolver(changeEmailSchema) })

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null)
    if (email.toLowerCase() === user?.email?.toLowerCase()) {
      setFormError('Esse já é o seu e-mail atual.')
      return
    }
    try {
      await updateEmail(email)
      setPending(email)
      reset()
      toast('Enviamos um link de confirmação.')
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <Card>
      <CardHeader title="E-mail" description={<>E-mail atual: <strong className="text-text">{user?.email}</strong></>} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        {pending && (
          <Alert kind="success">
            Confirme a troca pelo link enviado para <strong>{pending}</strong>. Dependendo da configuração, também pode
            ser necessário confirmar no e-mail atual. O e-mail só muda depois da confirmação.
          </Alert>
        )}
        <Field label="Novo e-mail" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Button type="submit" variant="secondary" loading={isSubmitting}>
          Alterar e-mail
        </Button>
      </form>
    </Card>
  )
}

function ChangePasswordCard() {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema) })

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError(null)
    try {
      await updatePassword(password)
      reset()
      toast('Senha alterada com sucesso.')
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <Card>
      <CardHeader title="Senha" />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Field label="Nova senha" hint="Mínimo de 8 caracteres, com letras e números." error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label="Confirmar nova senha" error={errors.confirmPassword?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </Field>
        <Button type="submit" variant="secondary" loading={isSubmitting}>
          Alterar senha
        </Button>
      </form>
    </Card>
  )
}

function SessionsCard() {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  async function onSignOutEverywhere() {
    setBusy(true)
    try {
      await signOut('global')
    } catch (error) {
      toast(friendlyError(error), 'error')
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader
        title="Sessões"
        description="Encerra o acesso em todos os dispositivos em que você entrou, inclusive este."
      />
      <Button variant="secondary" loading={busy} onClick={onSignOutEverywhere}>
        Sair de todos os dispositivos
      </Button>
    </Card>
  )
}

const CONFIRM_WORD = 'EXCLUIR'

function DeleteAccountCard() {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function onDelete() {
    setBusy(true)
    setFormError(null)
    try {
      await deleteAccount()
      // O logout local dispara o redirecionamento para a tela de login
    } catch (error) {
      setFormError(friendlyError(error))
      toast('A conta não foi excluída.', 'error')
      setBusy(false)
    }
  }

  return (
    <Card className="border-danger/40">
      <CardHeader
        title="Excluir conta"
        description="Apaga sua conta e todos os dados associados de forma permanente. Esta ação não pode ser desfeita."
      />
      {!open ? (
        <Button variant="danger" onClick={() => setOpen(true)}>
          Excluir minha conta
        </Button>
      ) : (
        <div className="space-y-4">
          {formError && <Alert>{formError}</Alert>}
          <Field label={`Para confirmar, digite ${CONFIRM_WORD}`}>
            <Input value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="off" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" loading={busy} disabled={confirm !== CONFIRM_WORD} onClick={onDelete}>
              Excluir definitivamente
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setOpen(false)
                setConfirm('')
                setFormError(null)
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
