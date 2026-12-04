import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { FullScreenLoader } from '@/components/shared/FullScreenLoader'
import { useToast } from '@/components/shared/Toast'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../AuthProvider'
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas/authSchemas'
import { friendlyError, updatePassword } from '../services/authService'

/**
 * Destino do link do e-mail de recuperação. O link inicia uma sessão temporária
 * (fluxo PKCE); sem sessão, o link é inválido ou expirou.
 */
export function ResetPasswordPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema) })

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError(null)
    try {
      await updatePassword(password)
      toast('Senha redefinida com sucesso.')
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  if (loading) return <FullScreenLoader label="Validando link…" />

  if (!session) {
    return (
      <AuthLayout
        title="Link inválido ou expirado"
        footer={
          <Link to="/recuperar-senha" className="font-medium text-text underline underline-offset-4">
            Solicitar novo link
          </Link>
        }
      >
        <p className="text-sm text-muted">Por segurança, os links de redefinição funcionam uma única vez e por pouco tempo.</p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Nova senha" description="Escolha uma nova senha para sua conta.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Field label="Nova senha" hint="Mínimo de 8 caracteres, com letras e números." error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label="Confirmar nova senha" error={errors.confirmPassword?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </Field>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Salvar nova senha
        </Button>
      </form>
    </AuthLayout>
  )
}
