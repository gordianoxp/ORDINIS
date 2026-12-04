import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { useNow } from '@/lib/useNow'
import { toZoned } from '@/lib/zoned'

/** "Hoje" e horário atual no fuso do perfil (evita erros na virada do dia). */
export function useToday() {
  const { data: profile } = useProfile()
  const timeZone = safeTimezone(profile?.timezone)
  const now = useNow()
  const zoned = toZoned(now, timeZone)
  return { today: zoned.date, nowMinutes: zoned.minutes, timeZone, now, weekStartsOn: (profile?.week_starts_on ?? 0) as 0 | 1 }
}
