/** Fuso válido, ou São Paulo se o salvo for inválido. */
export function safeTimezone(timezone: string | null | undefined): string {
  const fallback = 'America/Sao_Paulo'
  if (!timezone) return fallback
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: timezone })
    return timezone
  } catch {
    return fallback
  }
}

/** Hora (0–23) no fuso informado. */
export function hourIn(date: Date, timezone: string): number {
  const hour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: timezone }).format(date)
  return Number(hour) % 24
}

export function greetingFor(date: Date, timezone: string): 'Bom dia' | 'Boa tarde' | 'Boa noite' {
  const hour = hourIn(date, timezone)
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** Ex.: "Sexta-feira, 20 de novembro de 2026". */
export function formatLongDate(date: Date, timezone: string): string {
  const text = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone,
  }).format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}
