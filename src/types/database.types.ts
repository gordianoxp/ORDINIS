/**
 * Tipos do banco de dados.
 * ATENÇÃO: este arquivo foi escrito à mão para a Etapa 1, espelhando a migrações
 * 20261119000001_foundation.sql 20261120000001_dashboard_preferences.sql e 20261121000001_routine_tasks_calendar_habits.sql (e as demais, incluindo 20261128000001_spiritual_life.sql). Depois de aplicar as migrações no seu projeto,
 * regenere-o com:  npm run db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]


/** Monta Insert (campos opcionais) e Update (tudo opcional) a partir da linha. */
type Table<Row, Required extends keyof Row = never> = {
  Row: Row
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>
  Update: Partial<Row>
  Relationships: []
}

export type Recurrence = Json

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          avatar_path: string | null
          theme: 'system' | 'light' | 'dark'
          timezone: string
          locale: 'pt-BR'
          week_starts_on: 0 | 1
          sidebar_collapsed: boolean
          dashboard_layout: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string
          avatar_path?: string | null
          theme?: 'system' | 'light' | 'dark'
          timezone?: string
          locale?: 'pt-BR'
          week_starts_on?: 0 | 1
          sidebar_collapsed?: boolean
          dashboard_layout?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          avatar_path?: string | null
          theme?: 'system' | 'light' | 'dark'
          timezone?: string
          locale?: 'pt-BR'
          week_starts_on?: 0 | 1
          sidebar_collapsed?: boolean
          dashboard_layout?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: Table<
        {
          id: string
          user_id: string
          scope: 'task' | 'goal' | 'project'
          name: string
          color: 'blue' | 'teal' | 'green' | 'violet' | 'amber' | 'rose' | 'slate'
          created_at: string
          updated_at: string
        },
        'name'
      >
      tags: Table<{ id: string; user_id: string; name: string; created_at: string }, 'name'>
      tasks: Table<
        {
          id: string
          user_id: string
          title: string
          description: string
          status: 'todo' | 'doing' | 'done'
          priority: 'low' | 'medium' | 'high'
          due_date: string | null
          due_time: string | null
          category_id: string | null
          recurrence: Json | null
          reminder_offset_minutes: number | null
          goal_id: string | null
          project_id: string | null
          completed_at: string | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'title'
      >
      task_tags: Table<{ task_id: string; tag_id: string; user_id: string }, 'task_id' | 'tag_id'>
      events: Table<
        {
          id: string
          user_id: string
          title: string
          description: string
          location: string
          starts_at: string
          ends_at: string
          all_day: boolean
          recurrence: Json | null
          reminder_offset_minutes: number | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'title' | 'starts_at' | 'ends_at'
      >
      habits: Table<
        {
          id: string
          user_id: string
          name: string
          description: string
          frequency: 'daily' | 'weekdays' | 'weekly'
          weekdays: number[]
          weekly_target: number | null
          daily_target: number
          unit: string
          time_of_day: string | null
          goal_id: string | null
          start_date: string
          archived_at: string | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'name'
      >
      habit_logs: Table<
        {
          id: string
          user_id: string
          habit_id: string
          log_date: string
          value: number
          created_at: string
          updated_at: string
        },
        'habit_id' | 'log_date'
      >
      streaks: Table<
        {
          id: string
          user_id: string
          name: string
          description: string
          emoji: string
          color: 'blue' | 'teal' | 'green' | 'violet' | 'amber' | 'rose' | 'slate' | 'orange'
          start_date: string
          goal_days: number | null
          archived_at: string | null
          created_at: string
          updated_at: string
        },
        'name' | 'start_date'
      >
      streak_schedules: Table<
        {
          id: string
          user_id: string
          streak_id: string
          effective_from: string
          frequency: 'daily' | 'weekdays'
          weekdays: number[]
          created_at: string
        },
        'streak_id' | 'effective_from' | 'frequency'
      >
      streak_checkins: Table<
        { id: string; user_id: string; streak_id: string; check_date: string; created_at: string },
        'streak_id' | 'check_date'
      >
      streak_achievements: Table<
        { id: string; user_id: string; streak_id: string; milestone: number; achieved_on: string; created_at: string },
        'streak_id' | 'milestone' | 'achieved_on'
      >
      goals: Table<
        {
          id: string
          user_id: string
          name: string
          description: string
          category_id: string | null
          start_date: string | null
          due_date: string | null
          progress: number
          notes: string
          status: 'active' | 'done' | 'archived'
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'name'
      >
      goal_milestones: Table<
        { id: string; user_id: string; goal_id: string; title: string; done: boolean; done_at: string | null; position: number; created_at: string },
        'goal_id' | 'title'
      >
      projects: Table<
        {
          id: string
          user_id: string
          name: string
          description: string
          cover_path: string | null
          status: 'planning' | 'active' | 'paused' | 'done'
          category_id: string | null
          start_date: string | null
          due_date: string | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'name'
      >
      project_stages: Table<
        { id: string; user_id: string; project_id: string; title: string; done: boolean; position: number; created_at: string },
        'project_id' | 'title'
      >
      project_notes: Table<
        { id: string; user_id: string; project_id: string; title: string; body: string; created_at: string; updated_at: string },
        'project_id'
      >
      project_files: Table<
        { id: string; user_id: string; project_id: string; path: string; name: string; size_bytes: number; mime_type: string; created_at: string },
        'project_id' | 'path' | 'name' | 'size_bytes'
      >
      project_activity: Table<
        { id: string; user_id: string; project_id: string; message: string; created_at: string },
        'project_id' | 'message'
      >
      fin_categories: Table<
        { id: string; user_id: string; type: 'income' | 'expense'; name: string; color: 'blue' | 'teal' | 'green' | 'violet' | 'amber' | 'rose' | 'slate' | 'orange'; created_at: string },
        'type' | 'name'
      >
      fin_recurring: Table<
        {
          id: string
          user_id: string
          type: 'income' | 'expense'
          amount: number
          description: string
          category_id: string | null
          frequency: 'weekly' | 'monthly' | 'yearly'
          start_date: string
          end_date: string | null
          active: boolean
          created_at: string
          updated_at: string
        },
        'type' | 'amount' | 'frequency' | 'start_date'
      >
      fin_transactions: Table<
        {
          id: string
          user_id: string
          type: 'income' | 'expense'
          amount: number
          tx_date: string
          category_id: string | null
          description: string
          recurring_id: string | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'type' | 'amount' | 'tx_date'
      >
      fin_budgets: Table<{ id: string; user_id: string; category_id: string; monthly_limit: number; created_at: string }, 'category_id' | 'monthly_limit'>
      fin_savings_goals: Table<
        { id: string; user_id: string; name: string; target_amount: number; target_date: string | null; archived_at: string | null; created_at: string },
        'name' | 'target_amount'
      >
      fin_savings_entries: Table<
        { id: string; user_id: string; goal_id: string; amount: number; entry_date: string; note: string; created_at: string },
        'goal_id' | 'amount' | 'entry_date'
      >
      journal_entries: Table<
        {
          id: string
          user_id: string
          title: string
          body: string
          entry_date: string
          tags: string[]
          deleted_at: string | null
          created_at: string
          updated_at: string
        },
        'entry_date'
      >
      journal_images: Table<{ id: string; user_id: string; entry_id: string; path: string; name: string; created_at: string }, 'entry_id' | 'path'>
      // ---- Vida Espiritual (migração 20261128000001_spiritual_life.sql) ----
      sp_settings: {
        Row: { user_id: string; rosary_scheme: 'traditional' | 'with_luminous'; created_at: string; updated_at: string }
        Insert: { user_id?: string; rosary_scheme?: 'traditional' | 'with_luminous'; created_at?: string; updated_at?: string }
        Update: Partial<{ user_id: string; rosary_scheme: 'traditional' | 'with_luminous'; created_at: string; updated_at: string }>
        Relationships: []
      }
      sp_prayers: Table<
        { id: string; user_id: string; title: string; body: string; category: string; source: string; created_at: string; updated_at: string },
        'title' | 'body'
      >
      sp_prayer_favorites: Table<{ id: string; user_id: string; system_slug: string | null; prayer_id: string | null; created_at: string }>
      sp_prayer_logs: Table<
        { id: string; user_id: string; system_slug: string | null; prayer_id: string | null; prayed_on: string; note: string; created_at: string },
        'prayed_on'
      >
      sp_rosary_logs: Table<
        {
          id: string
          user_id: string
          prayed_on: string
          mystery_set: 'joyful' | 'luminous' | 'sorrowful' | 'glorious'
          intention: string
          note: string
          created_at: string
          updated_at: string
        },
        'prayed_on' | 'mystery_set'
      >
      sp_books: Table<
        {
          id: string
          user_id: string
          title: string
          author: string
          category: string
          status: 'want' | 'reading' | 'paused' | 'done'
          total_pages: number | null
          current_page: number
          goal_date: string | null
          goal_per_day: number | null
          started_on: string | null
          finished_on: string | null
          notes: string
          created_at: string
          updated_at: string
        },
        'title'
      >
      sp_reading_logs: Table<
        {
          id: string
          user_id: string
          book_id: string
          logged_on: string
          pages_read: number
          page_to: number | null
          chapter: string
          note: string
          created_at: string
        },
        'book_id' | 'logged_on'
      >
      sp_book_notes: Table<
        { id: string; user_id: string; book_id: string; body: string; page_ref: string; created_at: string; updated_at: string },
        'book_id' | 'body'
      >
      sp_exam_entries: Table<
        {
          id: string
          user_id: string
          template_slug: string | null
          template_title: string
          examined_on: string
          marked: string[]
          notes: string
          created_at: string
          updated_at: string
        },
        'examined_on'
      >
      sp_rule_items: Table<
        {
          id: string
          user_id: string
          title: string
          kind: 'prayer' | 'mass' | 'reading' | 'devotion' | 'penance' | 'exam' | 'other'
          frequency: 'daily' | 'weekdays' | 'weekly' | 'monthly'
          weekdays: number[]
          time_of_day: string | null
          notes: string
          active: boolean
          sort_order: number
          created_at: string
          updated_at: string
        },
        'title'
      >
      sp_rule_logs: Table<{ id: string; user_id: string; item_id: string; logged_on: string; note: string; created_at: string }, 'item_id' | 'logged_on'>
      sp_sacrament_records: Table<
        {
          id: string
          user_id: string
          kind: 'confession' | 'mass' | 'communion' | 'baptism' | 'confirmation' | 'marriage' | 'holy_orders' | 'anointing' | 'other'
          occurred_on: string
          place: string
          note: string
          created_at: string
          updated_at: string
        },
        'kind' | 'occurred_on'
      >
      sp_journal_entries: Table<
        {
          id: string
          user_id: string
          title: string
          body: string
          resolution: string
          entry_date: string
          tags: string[]
          created_at: string
          updated_at: string
        },
        'entry_date'
      >
      sp_notes: Table<
        {
          id: string
          user_id: string
          title: string
          body: string
          kind: 'thought' | 'reference' | 'quote' | 'study' | 'other'
          source_ref: string
          tags: string[]
          pinned: boolean
          created_at: string
          updated_at: string
        },
        never
      >
      /** Conteúdo compartilhado: somente leitura para usuários autenticados. */
      sp_liturgical_feasts: {
        Row: {
          id: string
          calendar: 'rit-1962' | 'novus-ordo'
          month: number
          day: number
          name: string
          rank: 'I' | 'II' | 'III' | 'IV' | 'commemoration'
          color: 'white' | 'red' | 'green' | 'violet' | 'black' | 'rose'
          note: string
          source: string
          created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
