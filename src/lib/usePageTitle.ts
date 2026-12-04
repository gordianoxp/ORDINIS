import { useEffect } from 'react'

/** Atualiza o título da aba do navegador (ajuda na navegação e na acessibilidade). */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Ordinis`
  }, [title])
}
