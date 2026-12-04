// Edge Function: exclui a conta do usuário autenticado e todos os seus dados.
// Roda no backend porque exige a chave service_role (nunca exposta no frontend).
// Deploy: npx supabase functions deploy delete-account
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY são injetadas automaticamente.
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Não autenticado.' }, 401)

  // 1. Descobre quem está chamando, usando o JWT do próprio usuário
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  )
  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return json({ error: 'Sessão inválida.' }, 401)
  const userId = userData.user.id

  // 2. Com privilégios de serviço, remove arquivos e a conta
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  const { data: files } = await admin.storage.from('avatars').list(userId)
  if (files && files.length > 0) {
    await admin.storage.from('avatars').remove(files.map((f) => `${userId}/${f.name}`))
  }

  // Apaga auth.users; as tabelas de dados caem em cascata (on delete cascade)
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
  if (deleteError) return json({ error: 'Não foi possível excluir a conta.' }, 500)

  return json({ ok: true })
})
