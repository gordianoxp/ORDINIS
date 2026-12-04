import { diffDays, type ISODate } from '../../../lib/dates'

export type BookLike = {
  status: 'want' | 'reading' | 'paused' | 'done'
  total_pages: number | null
  current_page: number
  goal_date: ISODate | null
  goal_per_day: number | null
}

export const STATUS_LABEL = { reading: 'Lendo', want: 'Quero ler', paused: 'Pausado', done: 'Concluído' } as const

/** Progresso em % (0–100), ou null quando o total de páginas é desconhecido. */
export function progressPercent(book: Pick<BookLike, 'total_pages' | 'current_page' | 'status'>): number | null {
  if (book.status === 'done') return 100
  if (!book.total_pages) return null
  return Math.max(0, Math.min(100, Math.round((book.current_page / book.total_pages) * 100)))
}

/** Páginas por dia necessárias para cumprir o prazo escolhido; null se não houver prazo ou total. */
export function pagesPerDayNeeded(book: BookLike, today: ISODate): number | null {
  if (!book.goal_date || !book.total_pages) return null
  const remaining = Math.max(0, book.total_pages - book.current_page)
  const days = Math.max(1, diffDays(book.goal_date, today) + 1)
  return remaining === 0 ? 0 : Math.ceil(remaining / days)
}

/** Nova página atual depois de um registro: nunca regride e respeita o total. */
export function nextCurrentPage(book: Pick<BookLike, 'current_page' | 'total_pages'>, pageTo: number | null, pagesRead: number): number {
  const reached = pageTo ?? book.current_page + pagesRead
  const capped = book.total_pages ? Math.min(reached, book.total_pages) : reached
  return Math.max(book.current_page, capped)
}
