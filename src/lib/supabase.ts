import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { env } from './env'

/**
 * Cliente único do Supabase. Usa apenas a chave pública (anon):
 * a segurança dos dados é garantida pelas políticas RLS no banco.
 * Se as variáveis faltarem, o app exibe a tela de configuração antes de usar este cliente.
 */
export const supabase = createClient<Database>(
  env?.VITE_SUPABASE_URL ?? 'http://localhost:54321',
  env?.VITE_SUPABASE_ANON_KEY ?? 'chave-ausente-configure-o-env',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  },
)
