import { supabase } from '@/lib/supabase'
import type {
  SpBook,
  SpBookNote,
  SpExamEntry,
  SpFeastRow,
  SpJournalEntry,
  SpNote,
  SpPrayer,
  SpPrayerFavorite,
  SpPrayerLog,
  SpReadingLog,
  SpRosaryLog,
  SpRuleItem,
  SpRuleLog,
  SpSacramentRecord,
  SpSettings,
} from '../types'
import { nextCurrentPage } from '../lib/reading'

/*
 * Todas as leituras e escritas passam pelo cliente autenticado: a segurança vem das
 * políticas RLS (cada linha só é visível ao dono). Nenhuma chave privada é usada aqui.
 */

type SaveTable =
  | 'sp_prayers'
  | 'sp_rosary_logs'
  | 'sp_books'
  | 'sp_book_notes'
  | 'sp_exam_entries'
  | 'sp_rule_items'
  | 'sp_sacrament_records'
  | 'sp_journal_entries'
  | 'sp_notes'

/** Inserção/edição genérica: o retorno é tipado por quem chama (a tabela é conhecida no ponto de uso). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loose = supabase as any

async function saveRow<Row>(table: SaveTable, id: string | null, payload: Record<string, unknown>): Promise<Row> {
  const query = id ? loose.from(table).update(payload).eq('id', id) : loose.from(table).insert(payload)
  const { data, error } = await query.select('*').single()
  if (error) throw error
  return data as Row
}

async function deleteRow(table: SaveTable | 'sp_prayer_logs' | 'sp_reading_logs', id: string): Promise<void> {
  const { error } = await loose.from(table).delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------- Preferências
export async function getSettings(): Promise<SpSettings | null> {
  const { data, error } = await supabase.from('sp_settings').select('*').maybeSingle()
  if (error) throw error
  return data
}
export async function saveRosaryScheme(userId: string, scheme: SpSettings['rosary_scheme']): Promise<void> {
  const { error } = await supabase.from('sp_settings').upsert({ user_id: userId, rosary_scheme: scheme }, { onConflict: 'user_id' })
  if (error) throw error
}

// ---------------------------------------------------------------------- Orações
export async function listPersonalPrayers(): Promise<SpPrayer[]> {
  const { data, error } = await supabase.from('sp_prayers').select('*').order('title')
  if (error) throw error
  return data
}
export type PrayerPayload = Pick<SpPrayer, 'title' | 'body' | 'category' | 'source'>
export const savePrayer = (id: string | null, payload: PrayerPayload) => saveRow<SpPrayer>('sp_prayers', id, payload)
export const deletePrayer = (id: string) => deleteRow('sp_prayers', id)

export async function listFavorites(): Promise<SpPrayerFavorite[]> {
  const { data, error } = await supabase.from('sp_prayer_favorites').select('*')
  if (error) throw error
  return data
}
/** Alterna o favorito. `target` é uma oração da tradição (slug) ou pessoal (id). */
export async function setFavorite(target: { slug?: string; id?: string }, favorite: boolean): Promise<void> {
  if (favorite) {
    const { error } = await supabase.from('sp_prayer_favorites').insert(target.slug ? { system_slug: target.slug } : { prayer_id: target.id })
    // 23505 = já era favorita (duas abas, por exemplo): estado final é o mesmo
    if (error && error.code !== '23505') throw error
    return
  }
  const query = supabase.from('sp_prayer_favorites').delete()
  const { error } = target.slug ? await query.eq('system_slug', target.slug) : await query.eq('prayer_id', target.id ?? '')
  if (error) throw error
}

export async function listPrayerLogs(): Promise<SpPrayerLog[]> {
  const { data, error } = await supabase.from('sp_prayer_logs').select('*').order('prayed_on', { ascending: false }).order('created_at', { ascending: false }).limit(500)
  if (error) throw error
  return data
}
export async function addPrayerLog(target: { slug?: string; id?: string }, prayedOn: string, note: string): Promise<void> {
  const { error } = await supabase
    .from('sp_prayer_logs')
    .insert({ ...(target.slug ? { system_slug: target.slug } : { prayer_id: target.id }), prayed_on: prayedOn, note })
  if (error) throw error
}
export const deletePrayerLog = (id: string) => deleteRow('sp_prayer_logs', id)

// --------------------------------------------------------------------- Rosário
export async function listRosaryLogs(): Promise<SpRosaryLog[]> {
  const { data, error } = await supabase.from('sp_rosary_logs').select('*').order('prayed_on', { ascending: false }).order('created_at', { ascending: false }).limit(1000)
  if (error) throw error
  return data
}
export type RosaryPayload = Pick<SpRosaryLog, 'prayed_on' | 'mystery_set' | 'intention' | 'note'>
export const saveRosaryLog = (id: string | null, payload: RosaryPayload) => saveRow<SpRosaryLog>('sp_rosary_logs', id, payload)
export const deleteRosaryLog = (id: string) => deleteRow('sp_rosary_logs', id)

// ------------------------------------------------------------------- Liturgia
export async function listFeasts(): Promise<SpFeastRow[]> {
  const { data, error } = await supabase.from('sp_liturgical_feasts').select('*').eq('calendar', 'rit-1962')
  if (error) throw error
  return data
}

// ------------------------------------------------------------------- Leituras
export async function listBooks(): Promise<SpBook[]> {
  const { data, error } = await supabase.from('sp_books').select('*').order('updated_at', { ascending: false })
  if (error) throw error
  return data
}
export type BookPayload = Pick<
  SpBook,
  'title' | 'author' | 'category' | 'status' | 'total_pages' | 'current_page' | 'goal_date' | 'goal_per_day' | 'started_on' | 'finished_on' | 'notes'
>
export const saveBook = (id: string | null, payload: BookPayload) => saveRow<SpBook>('sp_books', id, payload)
export const deleteBook = (id: string) => deleteRow('sp_books', id)

export async function listReadingLogs(): Promise<SpReadingLog[]> {
  const { data, error } = await supabase.from('sp_reading_logs').select('*').order('logged_on', { ascending: false }).order('created_at', { ascending: false }).limit(2000)
  if (error) throw error
  return data
}
export type ReadingLogInput = { logged_on: string; pages_read: number; page_to: number | null; chapter: string; note: string }

/** Registra a leitura e atualiza o livro (página atual, situação e datas). */
export async function addReadingLog(book: SpBook, input: ReadingLogInput): Promise<void> {
  const { error } = await supabase.from('sp_reading_logs').insert({ book_id: book.id, ...input })
  if (error) throw error
  const current = nextCurrentPage(book, input.page_to, input.pages_read)
  const finished = book.total_pages !== null && current >= book.total_pages
  const update: Partial<SpBook> = {
    current_page: current,
    status: finished ? 'done' : book.status === 'done' ? 'done' : 'reading',
    started_on: book.started_on ?? input.logged_on,
    finished_on: finished ? (book.finished_on ?? input.logged_on) : book.finished_on,
  }
  const { error: updateError } = await supabase.from('sp_books').update(update).eq('id', book.id)
  if (updateError) throw updateError
}
export const deleteReadingLog = (id: string) => deleteRow('sp_reading_logs', id)

export async function listBookNotes(): Promise<SpBookNote[]> {
  const { data, error } = await supabase.from('sp_book_notes').select('*').order('created_at', { ascending: false }).limit(2000)
  if (error) throw error
  return data
}
export const saveBookNote = (id: string | null, payload: { book_id?: string; body: string; page_ref: string }) => saveRow<SpBookNote>('sp_book_notes', id, payload)
export const deleteBookNote = (id: string) => deleteRow('sp_book_notes', id)

// ----------------------------------------------------- Exame de consciência
export async function listExamEntries(): Promise<SpExamEntry[]> {
  const { data, error } = await supabase.from('sp_exam_entries').select('*').order('examined_on', { ascending: false }).order('created_at', { ascending: false }).limit(1000)
  if (error) throw error
  return data
}
export type ExamPayload = Pick<SpExamEntry, 'template_slug' | 'template_title' | 'examined_on' | 'marked' | 'notes'>
export const saveExamEntry = (id: string | null, payload: ExamPayload) => saveRow<SpExamEntry>('sp_exam_entries', id, payload)
export const deleteExamEntry = (id: string) => deleteRow('sp_exam_entries', id)

// ----------------------------------------------------------- Regra de vida
export async function listRuleItems(): Promise<SpRuleItem[]> {
  const { data, error } = await supabase.from('sp_rule_items').select('*').order('sort_order').order('created_at')
  if (error) throw error
  return data
}
export type RuleItemPayload = Pick<SpRuleItem, 'title' | 'kind' | 'frequency' | 'weekdays' | 'time_of_day' | 'notes' | 'active'>
export const saveRuleItem = (id: string | null, payload: RuleItemPayload & { sort_order?: number }) => saveRow<SpRuleItem>('sp_rule_items', id, payload)
export const deleteRuleItem = (id: string) => deleteRow('sp_rule_items', id)

export async function listRuleLogs(sinceISO: string): Promise<SpRuleLog[]> {
  const { data, error } = await supabase.from('sp_rule_logs').select('*').gte('logged_on', sinceISO).order('logged_on', { ascending: false }).limit(5000)
  if (error) throw error
  return data
}
/** Marca ou desmarca o cumprimento de um item em uma data (um registro por item por dia). */
export async function setRuleLog(itemId: string, date: string, done: boolean): Promise<void> {
  if (done) {
    const { error } = await supabase.from('sp_rule_logs').upsert({ item_id: itemId, logged_on: date }, { onConflict: 'item_id,logged_on', ignoreDuplicates: true })
    if (error) throw error
    return
  }
  const { error } = await supabase.from('sp_rule_logs').delete().eq('item_id', itemId).eq('logged_on', date)
  if (error) throw error
}

// --------------------------------------------------------------- Sacramentos
export async function listSacraments(): Promise<SpSacramentRecord[]> {
  const { data, error } = await supabase.from('sp_sacrament_records').select('*').order('occurred_on', { ascending: false }).order('created_at', { ascending: false }).limit(2000)
  if (error) throw error
  return data
}
export type SacramentPayload = Pick<SpSacramentRecord, 'kind' | 'occurred_on' | 'place' | 'note'>
export const saveSacrament = (id: string | null, payload: SacramentPayload) => saveRow<SpSacramentRecord>('sp_sacrament_records', id, payload)
export const deleteSacrament = (id: string) => deleteRow('sp_sacrament_records', id)

// ------------------------------------------------------------------- Diário
export async function listSpiritualJournal(): Promise<SpJournalEntry[]> {
  const { data, error } = await supabase.from('sp_journal_entries').select('*').order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(3000)
  if (error) throw error
  return data
}
export type SpiritualJournalPayload = Pick<SpJournalEntry, 'title' | 'body' | 'resolution' | 'entry_date' | 'tags'>
export const saveSpiritualJournal = (id: string | null, payload: SpiritualJournalPayload) => saveRow<SpJournalEntry>('sp_journal_entries', id, payload)
export const deleteSpiritualJournal = (id: string) => deleteRow('sp_journal_entries', id)

// ---------------------------------------------------------------- Anotações
export async function listSpiritualNotes(): Promise<SpNote[]> {
  const { data, error } = await supabase.from('sp_notes').select('*').order('pinned', { ascending: false }).order('updated_at', { ascending: false }).limit(3000)
  if (error) throw error
  return data
}
export type SpiritualNotePayload = Pick<SpNote, 'title' | 'body' | 'kind' | 'source_ref' | 'tags' | 'pinned'>
export const saveSpiritualNote = (id: string | null, payload: SpiritualNotePayload) => saveRow<SpNote>('sp_notes', id, payload)
export const deleteSpiritualNote = (id: string) => deleteRow('sp_notes', id)
