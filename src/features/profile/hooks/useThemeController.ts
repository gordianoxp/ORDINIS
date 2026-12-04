import { useEffect } from 'react'
import { useProfile } from './useProfile'

const THEME_CACHE_KEY = 'ordinis-theme'
type Theme = 'system' | 'light' | 'dark'

function applyTheme(theme: Theme) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = theme === 'dark' || (theme === 'system' && prefersDark)
  document.documentElement.classList.toggle('dark', dark)
}

/**
 * Aplica o tema salvo no perfil (fonte da verdade: banco de dados).
 * O navegador guarda apenas uma cópia do valor, só para evitar o "flash" de tema ao abrir a página.
 */
export function useThemeController() {
  const { data: profile } = useProfile()
  const theme: Theme = profile?.theme ?? (localStorage.getItem(THEME_CACHE_KEY) as Theme | null) ?? 'dark'

  useEffect(() => {
    applyTheme(theme)
    if (profile) {
      try {
        localStorage.setItem(THEME_CACHE_KEY, profile.theme)
      } catch {
        /* armazenamento indisponível: sem problema */
      }
    }
    if (theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme, profile])
}
