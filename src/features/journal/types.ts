import type { Database } from '@/types/database.types'

export type JournalEntry = Database['public']['Tables']['journal_entries']['Row']
export type JournalImage = Database['public']['Tables']['journal_images']['Row']
