import type { ComponentType } from 'react'

/** Contrato mínimo de um ícone (compatível com os ícones Lucide e com os ícones próprios do Ordinis). */
export type IconProps = {
  className?: string
  strokeWidth?: number
  'aria-hidden'?: boolean | 'true' | 'false'
}
export type IconComponent = ComponentType<IconProps>
