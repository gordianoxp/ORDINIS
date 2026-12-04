import { useThemeController } from '../hooks/useThemeController'

/** Componente sem interface que mantém o tema da página em sincronia com o perfil. */
export function ThemeController() {
  useThemeController()
  return null
}
