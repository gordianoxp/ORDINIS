import { useMemo } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import { addDays } from '@/lib/dates'
import { toFixedFeasts, type FixedFeast } from '../lib/liturgy'
import type { RosaryScheme } from '../content/rosary'
import * as api from '../services/spiritualService'
import type { SpBook, SpPrayer } from '../types'

// Chaves de consulta (devem coincidir com o mapa de tabelas em RealtimeSync)
export const SP_KEYS = {
  settings: ['sp-settings'],
  prayers: ['sp-prayers'],
  favorites: ['sp-prayer-favorites'],
  prayerLogs: ['sp-prayer-logs'],
  rosary: ['sp-rosary'],
  feasts: ['sp-feasts'],
  books: ['sp-books'],
  readingLogs: ['sp-reading-logs'],
  bookNotes: ['sp-book-notes'],
  exam: ['sp-exam'],
  ruleItems: ['sp-rule-items'],
  ruleLogs: ['sp-rule-logs'],
  sacraments: ['sp-sacraments'],
  journal: ['sp-journal'],
  notes: ['sp-notes'],
} as const

export const useSpSettings = () => useOwnedQuery(SP_KEYS.settings, api.getSettings)
export const usePersonalPrayers = () => useOwnedQuery(SP_KEYS.prayers, api.listPersonalPrayers)
export const usePrayerFavorites = () => useOwnedQuery(SP_KEYS.favorites, api.listFavorites)
export const usePrayerLogs = () => useOwnedQuery(SP_KEYS.prayerLogs, api.listPrayerLogs)
export const useRosaryLogs = () => useOwnedQuery(SP_KEYS.rosary, api.listRosaryLogs)
export const useFeastRows = () => useOwnedQuery(SP_KEYS.feasts, api.listFeasts)
export const useBooks = () => useOwnedQuery(SP_KEYS.books, api.listBooks)
export const useReadingLogs = () => useOwnedQuery(SP_KEYS.readingLogs, api.listReadingLogs)
export const useBookNotes = () => useOwnedQuery(SP_KEYS.bookNotes, api.listBookNotes)
export const useExamEntries = () => useOwnedQuery(SP_KEYS.exam, api.listExamEntries)
export const useRuleItems = () => useOwnedQuery(SP_KEYS.ruleItems, api.listRuleItems)
export const useSacraments = () => useOwnedQuery(SP_KEYS.sacraments, api.listSacraments)
export const useSpiritualJournal = () => useOwnedQuery(SP_KEYS.journal, api.listSpiritualJournal)
export const useSpiritualNotes = () => useOwnedQuery(SP_KEYS.notes, api.listSpiritualNotes)

/** Registros da regra de vida dos últimos 400 dias a partir de `today`. */
export const useRuleLogs = (today: string) => useOwnedQuery([...SP_KEYS.ruleLogs, addDays(today, -400)], () => api.listRuleLogs(addDays(today, -400)))

/** Esquema do Rosário preferido (tradicional por padrão). */
export function useRosaryScheme(): RosaryScheme {
  const { data } = useSpSettings()
  return data?.rosary_scheme ?? 'traditional'
}

/** Festas fixas do calendário de 1962, já no formato do motor litúrgico. */
export function useFixedFeasts(): { feasts: FixedFeast[]; loading: boolean; failed: boolean } {
  const query = useFeastRows()
  const feasts = useMemo(() => toFixedFeasts(query.data ?? []), [query.data])
  return { feasts, loading: query.isPending, failed: query.isError }
}

// -------------------------------------------------------------------- Ações

export function useSpiritualActions() {
  const { user } = useAuth()
  const { run, toast } = useRunner(Object.values(SP_KEYS))

  return {
    toast,
    saveScheme: (scheme: RosaryScheme) => run(() => api.saveRosaryScheme(user!.id, scheme)),

    savePrayer: (prayer: SpPrayer | null, payload: api.PrayerPayload) => run(() => api.savePrayer(prayer?.id ?? null, payload)),
    deletePrayer: (prayer: SpPrayer) => run(() => api.deletePrayer(prayer.id)),
    setFavorite: (target: { slug?: string; id?: string }, favorite: boolean) => run(() => api.setFavorite(target, favorite)),
    logPrayer: (target: { slug?: string; id?: string }, date: string, note = '') => run(() => api.addPrayerLog(target, date, note)),
    deletePrayerLog: (id: string) => run(() => api.deletePrayerLog(id)),

    saveRosary: (id: string | null, payload: api.RosaryPayload) => run(() => api.saveRosaryLog(id, payload)),
    deleteRosary: (id: string) => run(() => api.deleteRosaryLog(id)),

    saveBook: (book: SpBook | null, payload: api.BookPayload) => run(() => api.saveBook(book?.id ?? null, payload)),
    deleteBook: (book: SpBook) => run(() => api.deleteBook(book.id)),
    addReading: (book: SpBook, input: api.ReadingLogInput) => run(() => api.addReadingLog(book, input)),
    deleteReading: (id: string) => run(() => api.deleteReadingLog(id)),
    saveBookNote: (id: string | null, payload: { book_id?: string; body: string; page_ref: string }) => run(() => api.saveBookNote(id, payload)),
    deleteBookNote: (id: string) => run(() => api.deleteBookNote(id)),

    saveExam: (id: string | null, payload: api.ExamPayload) => run(() => api.saveExamEntry(id, payload)),
    deleteExam: (id: string) => run(() => api.deleteExamEntry(id)),

    saveRuleItem: (id: string | null, payload: api.RuleItemPayload & { sort_order?: number }) => run(() => api.saveRuleItem(id, payload)),
    deleteRuleItem: (id: string) => run(() => api.deleteRuleItem(id)),
    setRuleLog: (itemId: string, date: string, done: boolean) => run(() => api.setRuleLog(itemId, date, done)),

    saveSacrament: (id: string | null, payload: api.SacramentPayload) => run(() => api.saveSacrament(id, payload)),
    deleteSacrament: (id: string) => run(() => api.deleteSacrament(id)),

    saveJournal: (id: string | null, payload: api.SpiritualJournalPayload) => run(() => api.saveSpiritualJournal(id, payload)),
    deleteJournal: (id: string) => run(() => api.deleteSpiritualJournal(id)),

    saveNote: (id: string | null, payload: api.SpiritualNotePayload) => run(() => api.saveSpiritualNote(id, payload)),
    deleteNote: (id: string) => run(() => api.deleteSpiritualNote(id)),
  }
}
