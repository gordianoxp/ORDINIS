import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '../components/AuthLayout'
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas/authSchemas'
import { friendlyError, sendPasswordReset } from '../services/authService'

export function ForgotPasswordPage() {
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema) })

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null)
    try {
      await sendPasswordReset(email)
      setSent(true)
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <AuthLayout
      title="Recuperar senha"
      description="Informe seu e-mail para receber o link de redefinição."
      footer={
        <Link to="/entrar" className="font-medium text-text underline underline-offset-4">
          Voltar para o login
        </Link>
      }
    >
      {sent ? (
        <Alert kind="success">
          Se esse e-mail estiver cadastrado, enviamos um link para redefinir a senha. O link expira em pouco tempo.
        </Alert>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError && <Alert>{formError}</Alert>}
          <Field label="E-mail" error={errors.email?.message}>
            <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
          </Field>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Enviar link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
