import { supabase } from '@/lib/supabase'
import { browserTimezone } from '@/lib/utils'

/** Erro de domínio com mensagem pronta para o usuário. */
export class AppError extends Error {}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
  weak_password: 'Essa senha é fraca demais. Use uma senha mais longa e variada.',
  same_password: 'A nova senha deve ser diferente da atual.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos e tente novamente.',
  reauthentication_needed: 'Por segurança, saia e entre novamente antes de fazer essa alteração.',
  email_exists: 'Não foi possível usar esse e-mail.',
  user_already_exists: 'Não foi possível concluir o cadastro com esses dados.',
  user_banned: 'Esta conta está indisponível.',
}

/** Converte qualquer erro em uma mensagem em português, sem vazar detalhes internos. */
export function friendlyError(error: unknown): string {
  if (error instanceof AppError) return error.message
  if (typeof error === 'object' && error !== null) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string' && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code]
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string' && /failed to fetch|network/i.test(message)) {
      return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.'
    }
  }
  return 'Algo deu errado. Tente novamente em instantes.'
}

// Origem + caminho base do app (ex.: https://usuario.github.io/ORDINIS no GitHub Pages).
// Sem o caminho base, os links dos e-mails levariam para fora do app.
const origin = () => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '')

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/**
 * Cadastro. Se o projeto exigir confirmação de e-mail, não há sessão imediata.
 * Resposta propositalmente igual para e-mail novo ou já existente (evita enumeração de contas).
 */
export async function signUp(input: { fullName: string; email: string; password: string }) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName, timezone: browserTimezone() },
      emailRedirectTo: `${origin()}/entrar`,
    },
  })
  if (error) throw error
  return { needsEmailConfirmation: !data.session }
}

export async function signOut(scope: 'local' | 'global' = 'local') {
  const { error } = await supabase.auth.signOut({ scope })
  if (error) throw error
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin()}/redefinir-senha`,
  })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

export async function updateEmail(email: string) {
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: `${origin()}/configuracoes` })
  if (error) throw error
}

/** Exclui a conta e todos os dados via Edge Function (usa service_role no backend). */
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' })
  if (error) throw new AppError('Não foi possível excluir a conta. Tente novamente.')
  await supabase.auth.signOut({ scope: 'local' })
}
