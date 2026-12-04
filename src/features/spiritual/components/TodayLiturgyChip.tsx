import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useToday } from '@/lib/useToday'
import { useFixedFeasts } from '../hooks/useSpiritual'
import { RANK_LABEL, liturgicalDay } from '../lib/liturgy'
import { ColorDot } from './common'

/**
 * Atalho para a Vida Espiritual com a celebração do dia (calendário de 1962).
 * Usa apenas dados litúrgicos públicos; nada de registros pessoais.
 */
export function TodayLiturgyChip() {
  const { today } = useToday()
  const { feasts } = useFixedFeasts()
  const day = useMemo(() => liturgicalDay(today, feasts), [today, feasts])
  return (
    <Link
      to="/vida-espiritual/calendario-liturgico"
      className="glass mt-4 inline-flex max-w-full items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-sm text-text transition-colors hover:border-gold/50"
    >
      <ColorDot color={day.color} />
      <span className="truncate">{day.title}</span>
      <span className="hidden shrink-0 text-xs text-muted sm:inline">· {RANK_LABEL[day.rank]}</span>
    </Link>
  )
}
