import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigErrorScreen } from '@/components/shared/ConfigErrorScreen'
import { envProblems } from '@/lib/env'
import './styles/index.css'

const root = createRoot(document.getElementById('root')!)

if (envProblems.length > 0) {
  // Sem configuração do Supabase: mostra instruções em vez de uma tela quebrada
  root.render(
    <StrictMode>
      <ConfigErrorScreen problems={envProblems} />
    </StrictMode>,
  )
} else {
  // Import dinâmico: o app (e o cliente Supabase) só carregam com a configuração válida
  import('./app/App').then(({ App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
}
