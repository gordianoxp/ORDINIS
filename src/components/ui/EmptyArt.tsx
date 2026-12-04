import type { ModuleKey } from './ModuleIcon'

/** Ilustrações de traço simples para estados vazios, na cor do módulo. */
export function EmptyArt({ kind, className = 'h-16 w-20' }: { kind: ModuleKey | 'generic'; className?: string }) {
  const accent = kind === 'generic' ? 'var(--primary)' : `var(--m-${kind})`
  const common = {
    viewBox: '0 0 80 64',
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
  }

  if (kind === 'tasks') {
    return (
      <svg {...common}>
        <rect x="14" y="8" width="52" height="48" rx="8" stroke="var(--border)" strokeWidth="2" fill="var(--surface)" />
        <path d="M24 22l3.5 3.5L34 19" stroke={accent} strokeWidth="2.5" />
        <path d="M40 22h18" stroke="var(--border)" strokeWidth="2.5" />
        <path d="M24 36l3.5 3.5L34 33" stroke={accent} strokeWidth="2.5" opacity=".55" />
        <path d="M40 36h14" stroke="var(--border)" strokeWidth="2.5" />
        <circle cx="29" cy="48" r="3.5" stroke="var(--border)" strokeWidth="2" />
        <path d="M40 48h10" stroke="var(--border)" strokeWidth="2.5" />
      </svg>
    )
  }
  if (kind === 'calendar') {
    return (
      <svg {...common}>
        <rect x="12" y="12" width="56" height="44" rx="8" stroke="var(--border)" strokeWidth="2" fill="var(--surface)" />
        <path d="M12 26h56" stroke="var(--border)" strokeWidth="2" />
        <path d="M26 8v8M54 8v8" stroke={accent} strokeWidth="2.5" />
        <circle cx="26" cy="38" r="2.5" fill="var(--border)" stroke="none" />
        <circle cx="40" cy="38" r="2.5" fill={accent} stroke="none" />
        <circle cx="54" cy="38" r="2.5" fill="var(--border)" stroke="none" />
        <circle cx="26" cy="48" r="2.5" fill="var(--border)" stroke="none" />
        <circle cx="40" cy="48" r="2.5" fill="var(--border)" stroke="none" />
      </svg>
    )
  }
  if (kind === 'habits') {
    return (
      <svg {...common}>
        <circle cx="40" cy="32" r="22" stroke="var(--border)" strokeWidth="2" fill="var(--surface)" />
        <path d="M40 10a22 22 0 0 1 19.1 11" stroke={accent} strokeWidth="3" />
        <path d="M31 33l6 6 12-13" stroke={accent} strokeWidth="3" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="40" cy="32" r="20" stroke="var(--border)" strokeWidth="2" fill="var(--surface)" />
      <circle cx="40" cy="32" r="11" stroke={accent} strokeWidth="2.5" opacity=".6" />
      <circle cx="40" cy="32" r="3" fill={accent} stroke="none" />
    </svg>
  )
}
