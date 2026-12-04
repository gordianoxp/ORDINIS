import { ArrowLeft, ArrowRight, FolderKanban } from 'lucide-react'
import { ColorDot } from '@/components/ui/ColorDot'
import { IconButton } from '@/components/ui/IconButton'
import { moduleColor } from '@/components/ui/ModuleIcon'
import { deadlineInfo } from '@/lib/deadline'
import { cn } from '@/lib/utils'
import { useSignedUrl } from '../hooks/useProjects'
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type Project, type ProjectStatus } from '../types'

type Props = {
  project: Project
  percent: number
  today: string
  category?: { name: string; color: string }
  onOpen: () => void
  /** no Kanban: botões para mover entre colunas */
  onMove?: (status: ProjectStatus) => void
}

export function ProjectCard({ project, percent, today, category, onOpen, onMove }: Props) {
  const { data: cover } = useSignedUrl(project.cover_path)
  const info = deadlineInfo(project.due_date, today, project.status === 'done')
  const index = PROJECT_STATUSES.indexOf(project.status)
  const prev = PROJECT_STATUSES[index - 1]
  const next = PROJECT_STATUSES[index + 1]

  return (
    <article className="overflow-hidden card-surface rounded-2xl border border-border bg-surface">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        {cover ? (
          <img src={cover} alt="" className="h-28 w-full object-cover" />
        ) : (
          <div className="flex h-20 items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--m-projects) 12%, var(--surface))' }}>
            <FolderKanban className="size-7" style={{ color: moduleColor('projects') }} strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
        <div className="space-y-3 p-4">
          <div>
            <h3 className="font-serif text-lg font-medium leading-snug text-text">{project.name}</h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
              <span>{PROJECT_STATUS_LABEL[project.status]}</span>
              <span className={cn(info.late && 'font-medium text-danger')}>{info.label}</span>
              {category && <span className="inline-flex items-center gap-1.5"><ColorDot color={category.color} />{category.name}</span>}
            </p>
          </div>
          <div>
            <div role="progressbar" aria-label={`Progresso: ${project.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: moduleColor('projects') }} />
            </div>
            <p className="mt-1 text-xs tabular-nums text-muted">{percent}%</p>
          </div>
        </div>
      </button>
      {onMove && (
        <div className="flex justify-end gap-1 border-t border-border px-2 py-1.5">
          {prev && <IconButton label={`Mover “${project.name}” para ${PROJECT_STATUS_LABEL[prev]}`} className="size-8" onClick={() => onMove(prev)}><ArrowLeft className="size-4" aria-hidden="true" /></IconButton>}
          {next && <IconButton label={`Mover “${project.name}” para ${PROJECT_STATUS_LABEL[next]}`} className="size-8" onClick={() => onMove(next)}><ArrowRight className="size-4" aria-hidden="true" /></IconButton>}
        </div>
      )}
    </article>
  )
}
