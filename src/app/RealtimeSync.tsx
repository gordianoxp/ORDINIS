import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'
import { supabase } from '@/lib/supabase'

/** Tabela do banco → prefixos das consultas que precisam ser atualizadas. */
const TABLES: Record<string, string[][]> = {
  tasks: [['tasks']],
  task_tags: [['task-tags']],
  categories: [['categories'], ['tasks']],
  tags: [['tags']],
  events: [['events']],
  habits: [['habits']],
  habit_logs: [['habit-logs']],
  goals: [['goals']],
  goal_milestones: [['goal-milestones']],
  projects: [['projects']],
  project_stages: [['project-stages']],
  project_notes: [['project-notes']],
  project_files: [['project-files']],
  project_activity: [['project-activity']],
  fin_categories: [['fin-categories']],
  fin_transactions: [['fin-transactions']],
  fin_recurring: [['fin-recurring']],
  fin_budgets: [['fin-budgets']],
  fin_savings_goals: [['fin-savings-goals']],
  fin_savings_entries: [['fin-savings-entries']],
  journal_entries: [['journal']],
  journal_images: [['journal-images']],
  streaks: [['streaks']],
  streak_schedules: [['streak-schedules']],
  streak_checkins: [['streak-checkins']],
  streak_achievements: [['streak-achievements']],
  // Vida Espiritual. Exame de consciência e registros sacramentais ficam de fora de propósito:
  // são os mais sensíveis e sincronizam por consulta ao abrir/voltar à tela.
  sp_settings: [['sp-settings']],
  sp_prayers: [['sp-prayers']],
  sp_prayer_favorites: [['sp-prayer-favorites']],
  sp_prayer_logs: [['sp-prayer-logs']],
  sp_rosary_logs: [['sp-rosary']],
  sp_books: [['sp-books']],
  sp_reading_logs: [['sp-reading-logs']],
  sp_book_notes: [['sp-book-notes']],
  sp_rule_items: [['sp-rule-items']],
  sp_rule_logs: [['sp-rule-logs']],
  sp_journal_entries: [['sp-journal']],
  sp_notes: [['sp-notes']],
}

/**
 * Sincronização entre dispositivos: quando algo muda no banco (em outro aparelho),
 * as listas abertas aqui são atualizadas sozinhas.
 */
export function RealtimeSync() {
  const { user } = useAuth()
  const client = useQueryClient()

  useEffect(() => {
    if (!user) return
    let timer: number | undefined
    const pending = new Set<string>()

    const flush = () => {
      for (const key of pending) void client.invalidateQueries({ queryKey: JSON.parse(key) as string[] })
      pending.clear()
    }

    const channel = supabase.channel(`ordinis-sync-${user.id}`)
    for (const [table, keys] of Object.entries(TABLES)) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        for (const key of keys) pending.add(JSON.stringify(key))
        window.clearTimeout(timer)
        timer = window.setTimeout(flush, 250)
      })
    }
    channel.subscribe()

    return () => {
      window.clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [user, client])

  return null
}
