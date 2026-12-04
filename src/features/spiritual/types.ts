import type { Database } from '@/types/database.types'

type T = Database['public']['Tables']
export type SpSettings = T['sp_settings']['Row']
export type SpPrayer = T['sp_prayers']['Row']
export type SpPrayerFavorite = T['sp_prayer_favorites']['Row']
export type SpPrayerLog = T['sp_prayer_logs']['Row']
export type SpRosaryLog = T['sp_rosary_logs']['Row']
export type SpBook = T['sp_books']['Row']
export type SpReadingLog = T['sp_reading_logs']['Row']
export type SpBookNote = T['sp_book_notes']['Row']
export type SpExamEntry = T['sp_exam_entries']['Row']
export type SpRuleItem = T['sp_rule_items']['Row']
export type SpRuleLog = T['sp_rule_logs']['Row']
export type SpSacramentRecord = T['sp_sacrament_records']['Row']
export type SpJournalEntry = T['sp_journal_entries']['Row']
export type SpNote = T['sp_notes']['Row']
export type SpFeastRow = T['sp_liturgical_feasts']['Row']

export type BookStatus = SpBook['status']
export type RuleKind = SpRuleItem['kind']
export type RuleFrequency = SpRuleItem['frequency']
export type SacramentKind = SpSacramentRecord['kind']
export type NoteKind = SpNote['kind']

/** Oração unificada para a biblioteca: da tradição ou pessoal. */
export type LibraryPrayer = {
  /** 's:<slug>' (tradição) ou 'p:<uuid>' (pessoal). */
  key: string
  title: string
  body: string
  categoryName: string
  categorySlug: string
  source: string
  personal: boolean
  language: 'pt-BR' | 'la'
  slug?: string
  id?: string
}
