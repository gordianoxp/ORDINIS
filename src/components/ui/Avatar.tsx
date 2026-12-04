import { cn } from '@/lib/utils'

type AvatarProps = {
  src?: string | null
  name?: string | null
  fallback: string
  className?: string
}

/** Foto de perfil, com iniciais quando não houver imagem. */
export function Avatar({ src, name, fallback, className }: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full',
        'bg-surface-muted text-sm font-medium text-text',
        className,
      )}
    >
      {src ? (
        <img src={src} alt={name ? `Foto de ${name}` : 'Foto de perfil'} className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{fallback}</span>
      )}
    </span>
  )
}
