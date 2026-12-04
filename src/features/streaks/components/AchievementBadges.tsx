import { Lock } from 'lucide-react'
import { categoryColorVar } from '@/components/ui/ColorDot'
import { formatNumericDate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { MILESTONES } from '../lib/streakLogic'
import type { StreakAchievement } from '../types'

type Props = { best: number; achievements: StreakAchievement[]; color: string; emoji: string }

/** Conquistas por sequência (7, 15, 30, 50, 100 e 365 dias): desbloqueadas ficam na cor da constância. */
export function AchievementBadges({ best, achievements, color, emoji }: Props) {
  const tint = categoryColorVar(color)
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {MILESTONES.map((milestone) => {
        const unlocked = best >= milestone
        const record = achievements.find((a) => a.milestone === milestone)
        return (
          <li
            key={milestone}
            aria-label={unlocked ? `${milestone} dias: conquistada` : `${milestone} dias: ainda não conquistada`}
            className={cn('flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center', unlocked ? 'border-transparent' : 'border-dashed border-border')}
            style={unlocked ? { backgroundColor: `color-mix(in srgb, ${tint} 14%, var(--surface))` } : undefined}
          >
            <span className={cn('text-2xl', !unlocked && 'opacity-40 grayscale')} aria-hidden="true">
              {unlocked ? emoji : <Lock className="mx-auto size-5 text-muted" />}
            </span>
            <span className={cn('font-serif text-lg font-medium tabular-nums', unlocked ? 'text-text' : 'text-muted')}>{milestone}</span>
            <span className="text-[11px] leading-tight text-muted">{unlocked ? (record ? formatNumericDate(record.achieved_on) : 'dias seguidos') : 'dias seguidos'}</span>
          </li>
        )
      })}
    </ul>
  )
}
