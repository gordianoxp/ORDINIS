import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold text-text">Página não encontrada</h1>
      <p className="text-sm text-muted">O endereço que você abriu não existe ou foi movido.</p>
      <Link to="/" className="text-sm font-medium text-text underline underline-offset-4">
        Voltar ao início
      </Link>
    </div>
  )
}
