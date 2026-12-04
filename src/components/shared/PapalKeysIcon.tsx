import type { IconProps } from '@/components/ui/icon'

/**
 * Brasão papal em versão minimalista: tiara com cruz e as duas chaves cruzadas
 * (as chaves de São Pedro). Traço único e cor herdada (currentColor), como os demais ícones.
 */
export function PapalKeysIcon({ className, 'aria-hidden': ariaHidden = true }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={ariaHidden}
      className={className}
    >
      {/* tiara */}
      <path d="M11 13C11 8 12.9 5.2 16 5.2S21 8 21 13Z" />
      <path d="M11.3 9.3H20.7" />
      <path d="M16 1.6V4.4M14.7 2.8H17.3" />
      {/* chaves cruzadas: hastes, cabeças e anéis */}
      <path d="M7 11.5 22.2 24" />
      <path d="M25 11.5 9.8 24" />
      <path d="M5.6 13.2 8.4 9.8 5.9 7.8 3.1 11.2Z" />
      <path d="M26.4 13.2 23.6 9.8 26.1 7.8 28.9 11.2Z" />
      <circle cx="24.8" cy="26.2" r="3.4" />
      <circle cx="7.2" cy="26.2" r="3.4" />
    </svg>
  )
}
