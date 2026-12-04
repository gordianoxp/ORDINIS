import clsx, { type ClassValue } from 'clsx'

/** Junta classes condicionais. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/** Fuso horário do navegador (ex.: "America/Bahia"). */
export function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'
  } catch {
    return 'America/Sao_Paulo'
  }
}

/** Primeiro nome para saudações. */
export function firstName(fullName: string | null | undefined, fallback = ''): string {
  const name = (fullName ?? '').trim()
  return name ? (name.split(/\s+/)[0] ?? fallback) : fallback
}

/** Iniciais para o avatar. */
export function initials(fullName: string | null | undefined, email?: string | null): string {
  const name = (fullName ?? '').trim()
  if (name) {
    const parts = name.split(/\s+/)
    const first = parts[0]?.[0] ?? ''
    const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
    return (first + last).toUpperCase()
  }
  return (email?.[0] ?? '?').toUpperCase()
}
