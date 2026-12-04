import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '../components/AuthLayout'
import { loginSchema, type LoginValues } from '../schemas/authSchemas'
import { friendlyError, signIn } from '../services/authService'

export function LoginPage() {
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null)
    try {
      await signIn(email, password)
      // O redirecionamento é feito pelo PublicOnlyRoute assim que a sessão existir
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  return (
    <AuthLayout
      title="Entrar"
      description="Acesse sua conta para continuar."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastrar" className="font-medium text-text underline underline-offset-4">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Field label="E-mail" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field label="Senha" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        <div className="text-right">
          <Link to="/recuperar-senha" className="text-sm text-muted underline underline-offset-4 hover:text-text">
            Esqueci minha senha
          </Link>
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
