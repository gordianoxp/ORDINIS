import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(20),
})

const parsed = envSchema.safeParse(import.meta.env)

/** Variáveis validadas, ou null se faltar algo. */
export const env = parsed.success ? parsed.data : null

/** Lista das variáveis ausentes/inválidas (para a tela de configuração). */
export const envProblems: string[] = parsed.success
  ? []
  : [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))]
