import { supabase } from './supabase'

/** Tabelas que usam "excluir" reversível (coluna deleted_at). */
export type SoftTable = 'tasks' | 'events' | 'habits' | 'goals' | 'projects' | 'fin_transactions' | 'journal_entries'

type Loose = {
  from: (table: string) => {
    update: (values: Record<string, unknown>) => { eq: (column: string, value: string) => Promise<{ error: { message: string } | null }> }
  }
}

async function mark(table: SoftTable, id: string, value: string | null) {
  const { error } = await (supabase as unknown as Loose).from(table).update({ deleted_at: value }).eq('id', id)
  if (error) throw new Error(error.message)
}

export const softDelete = (table: SoftTable, id: string) => mark(table, id, new Date().toISOString())
export const restoreRow = (table: SoftTable, id: string) => mark(table, id, null)
