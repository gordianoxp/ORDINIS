import { cn } from '@/lib/utils'
import type { IconComponent } from './icon'

export type ModuleKey = 'tasks' | 'calendar' | 'habits' | 'goals' | 'projects' | 'finance' | 'diary' | 'spiritual' | 'streak'

export const moduleColor = (key: ModuleKey) => `var(--m-${key})`

/** Cor do módulo para usar em style (texto, bordas, fundos suaves). */
export function moduleTint(key: ModuleKey, percent = 14) {
  return {
    color: moduleColor(key),
    backgroundColor: `color-mix(in srgb, ${moduleColor(key)} ${percent}%, var(--surface))`,
  }
}

type ModuleIconProps = {
  /** Sem módulo: quadro neutro na cor de destaque do app. */
  module?: ModuleKey
  icon: IconComponent
  className?: string
  iconClassName?: string
}

/** Ícone dentro de um quadro suavemente tingido com a cor do módulo. */
export function ModuleIcon({ module, icon: Icon, className, iconClassName }: ModuleIconProps) {
  return (
    <span
      className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', className)}
      style={module ? moduleTint(module) : { color: 'var(--primary)', backgroundColor: 'var(--accent-soft)' }}
    >
      <Icon className={cn('size-[18px]', iconClassName)} strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}
