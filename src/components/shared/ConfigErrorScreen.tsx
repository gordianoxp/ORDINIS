import { Card } from '@/components/ui/Card'

/** Exibida quando as variáveis de ambiente do Supabase não foram configuradas. */
export function ConfigErrorScreen({ problems }: { problems: string[] }) {
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <h1 className="text-lg font-semibold text-text">Configuração pendente</h1>
        <p className="mt-2 text-sm text-muted">
          O Ordinis ainda não sabe a qual projeto Supabase se conectar. Copie <code>.env.example</code> para{' '}
          <code>.env.local</code>, preencha os valores e reinicie o servidor.
        </p>
        <p className="mt-3 text-sm text-muted">Variáveis ausentes ou inválidas:</p>
        <ul className="mt-1 list-inside list-disc text-sm text-text">
          {problems.map((name) => (
            <li key={name}>
              <code>{name}</code>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
