import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '../components/AuthLayout'
import { registerSchema, type RegisterValues } from '../schemas/authSchemas'
import { friendlyError, signUp } from '../services/authService'

export function RegisterPage() {
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })

  const onSubmit = handleSubmit(async ({ fullName, email, password }) => {
    setFormError(null)
    try {
      const { needsEmailConfirmation } = await signUp({ fullName, email, password })
      if (needsEmailConfirmation) setSentTo(email)
      // Sem confirmação de e-mail: a sessão já existe e o PublicOnlyRoute redireciona
    } catch (error) {
      setFormError(friendlyError(error))
    }
  })

  if (sentTo) {
    return (
      <AuthLayout
        title="Verifique seu e-mail"
        footer={
          <Link to="/entrar" className="font-medium text-text underline underline-offset-4">
            Voltar para o login
          </Link>
        }
      >
        <p className="text-sm text-muted">
          Se o endereço <strong className="text-text">{sentTo}</strong> puder ser usado, você receberá em instantes
          um link para confirmar o cadastro. Depois de confirmar, é só entrar. Não esqueça de olhar a caixa de spam.
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Criar conta"
      description="Seus dados ficam protegidos e sincronizados entre seus dispositivos."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-medium text-text underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Field label="Nome" error={errors.fullName?.message}>
          <Input autoComplete="name" {...register('fullName')} />
        </Field>
        <Field label="E-mail" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field
          label="Senha"
          hint="Mínimo de 8 caracteres, com letras e números."
          error={errors.password?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label="Confirmar senha" error={errors.confirmPassword?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </Field>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Criar conta
        </Button>
      </form>
    </AuthLayout>
  )
}
