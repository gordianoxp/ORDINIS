import { useMemo, useState } from 'react'
import { Columns3, LayoutList, Plus, Search, Settings2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ColorDot } from '@/components/ui/ColorDot'
import { EmptyArt } from '@/components/ui/EmptyArt'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { safeTimezone } from '@/lib/date'
import { todayIn } from '@/lib/zoned'
import { usePageTitle } from '@/lib/usePageTitle'
import { useNow } from '@/lib/useNow'
import { CategoryManager } from '../components/CategoryManager'
import { KanbanBoard } from '../components/KanbanBoard'
import { TaskDialog } from '../components/TaskDialog'
import { TaskRow } from '../components/TaskRow'
import { useCategories, useTaskActions, useTags, useTaskTags, useTasks } from '../hooks/useTasks'
import { countByView, filterTasks, groupByCategory, sortTasks, type TaskView } from '../lib/taskFilters'
import type { Task, TaskStatus } from '../types'

const EMPTY: Record<TaskView, { title: string; text: string }> = {
  all: { title: 'Nenhuma tarefa em aberto', text: 'Adicione a primeira acima ou use “Nova tarefa” para incluir prazo, categoria e lembrete.' },
  today: { title: 'Nada para hoje', text: 'Nenhuma tarefa tem prazo para hoje.' },
  upcoming: { title: 'Nada à vista', text: 'Tarefas com prazo futuro aparecerão aqui.' },
  overdue: { title: 'Tudo em dia', text: 'Você não tem tarefas atrasadas.' },
  done: { title: 'Nenhuma tarefa concluída', text: 'As tarefas que você concluir ficarão registradas aqui.' },
  category: { title: 'Nenhuma tarefa em aberto', text: 'Suas tarefas aparecerão agrupadas por categoria.' },
}

export function TasksPage() {
  usePageTitle('Tarefas')
  const { data: profile } = useProfile()
  const now = useNow()
  const today = todayIn(safeTimezone(profile?.timezone), now)

  const tasksQuery = useTasks()
  const categories = useCategories().data ?? []
  const tags = useTags().data ?? []
  const links = useTaskTags().data ?? []
  const actions = useTaskActions()

  const [mode, setMode] = useState<'list' | 'kanban'>('list')
  const [view, setView] = useState<TaskView>('all')
  const [categoryId, setCategoryId] = useState('all')
  const [query, setQuery] = useState('')
  const [quick, setQuick] = useState('')
  const [quickBusy, setQuickBusy] = useState(false)
  const [dialog, setDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })
  const [manageOpen, setManageOpen] = useState(false)

  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data])

  const tagNamesByTask = useMemo(() => {
    const names = new Map(tags.map((t) => [t.id, t.name]))
    const map = new Map<string, string[]>()
    for (const link of links) {
      const name = names.get(link.tag_id)
      if (name) map.set(link.task_id, [...(map.get(link.task_id) ?? []), name])
    }
    return map
  }, [tags, links])

  const counts = useMemo(() => countByView(tasks, today), [tasks, today])
  const visible = useMemo(
    () => sortTasks(filterTasks(tasks, { view: mode === 'kanban' ? 'every' : view, today, categoryId, query })),
    [tasks, mode, view, today, categoryId, query],
  )

  const toggle = (task: Task, done: boolean) => void actions.setStatus(task, done ? 'done' : 'todo')
  const move = (task: Task, status: TaskStatus) => void actions.setStatus(task, status)
  const open = (task: Task | null) => setDialog({ open: true, task })

  async function quickAdd() {
    const title = quick.trim()
    if (!title) return
    setQuickBusy(true)
    const saved = await actions.save({
      task: null,
      tagIds: [],
      payload: {
        title,
        description: '',
        status: 'todo',
        priority: 'medium',
        due_date: view === 'today' ? today : null,
        due_time: null,
        category_id: categoryId !== 'all' && categoryId !== 'none' ? categoryId : null,
        recurrence: null,
        reminder_offset_minutes: null,
        goal_id: null,
        project_id: null,
        completed_at: null,
      },
    })
    if (saved) setQuick('')
    setQuickBusy(false)
  }

  const rows = (list: Task[]) => (
    <ul>
      {list.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          category={categories.find((c) => c.id === task.category_id)}
          tagNames={tagNamesByTask.get(task.id) ?? []}
          today={today}
          onToggle={(done) => toggle(task, done)}
          onOpen={() => open(task)}
        />
      ))}
    </ul>
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Tarefas" description="Organize o que precisa ser feito, com prazos, prioridades e categorias.">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setManageOpen(true)}>
            <Settings2 className="size-4" aria-hidden="true" />
            Categorias
          </Button>
          <Button onClick={() => open(null)}>
            <Plus className="size-4" aria-hidden="true" />
            Nova tarefa
          </Button>
        </div>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Modo de exibição"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'list', label: (<><LayoutList className="size-4" aria-hidden="true" />Lista</>) },
            { value: 'kanban', label: (<><Columns3 className="size-4" aria-hidden="true" />Kanban</>) },
          ]}
        />
        {mode === 'list' && (
          <Segmented
            label="Filtrar tarefas"
            value={view}
            onChange={setView}
            options={[
              { value: 'all', label: 'Todas', count: counts.all },
              { value: 'today', label: 'Hoje', count: counts.today },
              { value: 'upcoming', label: 'Próximas', count: counts.upcoming },
              { value: 'overdue', label: 'Atrasadas', count: counts.overdue },
              { value: 'done', label: 'Concluídas' },
              { value: 'category', label: 'Por categoria' },
            ]}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar tarefas"
            placeholder="Buscar tarefas"
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Select aria-label="Filtrar por categoria" className="w-auto min-w-44" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="all">Todas as categorias</option>
          <option value="none">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      {mode === 'list' && view !== 'done' && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void quickAdd()
          }}
          className="flex gap-2"
        >
          <Input
            aria-label="Adicionar tarefa rapidamente"
            placeholder={view === 'today' ? 'Adicionar tarefa para hoje…' : 'Adicionar tarefa…'}
            autoComplete="off"
            value={quick}
            onChange={(event) => setQuick(event.target.value)}
          />
          <Button type="submit" variant="secondary" loading={quickBusy} disabled={!quick.trim()}>
            Adicionar
          </Button>
        </form>
      )}

      {tasksQuery.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6" label="Carregando tarefas…" />
        </div>
      ) : tasksQuery.isError ? (
        <Alert>Não foi possível carregar as tarefas. Confira se as migrações do banco foram aplicadas e tente de novo.</Alert>
      ) : mode === 'kanban' ? (
        <KanbanBoard
          tasks={visible}
          categories={categories}
          tagNamesByTask={tagNamesByTask}
          today={today}
          onOpen={open}
          onMove={move}
        />
      ) : visible.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <EmptyArt kind="tasks" />
          <div>
            <p className="font-serif text-lg text-text">{query ? 'Nada encontrado' : EMPTY[view].title}</p>
            <p className="mt-1 max-w-sm text-sm text-muted">{query ? 'Nenhuma tarefa corresponde à busca e aos filtros.' : EMPTY[view].text}</p>
          </div>
        </Card>
      ) : view === 'category' ? (
        <div className="space-y-5">
          {groupByCategory(visible, categories).map((group) => (
            <Card key={group.category?.id ?? 'none'} className="p-2 sm:p-3">
              <h2 className="flex items-center gap-2 px-3 pb-1 pt-2 font-serif text-base font-medium text-text">
                {group.category && <ColorDot color={group.category.color} />}
                {group.category?.name ?? 'Sem categoria'}
                <span className="text-sm font-normal tabular-nums text-muted">{group.tasks.length}</span>
              </h2>
              {rows(group.tasks)}
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-2 sm:p-3">{rows(visible)}</Card>
      )}

      <TaskDialog
        open={dialog.open}
        task={dialog.task}
        defaults={view === 'today' ? { dueDate: today } : undefined}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
      />
      <CategoryManager open={manageOpen} onClose={() => setManageOpen(false)} />
    </div>
  )
}
