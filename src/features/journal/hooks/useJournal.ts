import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'
import { restoreRow, softDelete } from '@/lib/crud'
import { useOwnedQuery } from '@/lib/useOwnedQuery'
import { useRunner } from '@/lib/useRunner'
import { imageUrl, listEntries, listImages, removeImage, saveEntry, uploadImage, type EntryPayload } from '../services/journalService'
import type { JournalEntry, JournalImage } from '../types'

export const useJournalEntries = () => useOwnedQuery(['journal'], listEntries)
export const useJournalImages = (entryId: string | undefined) => useOwnedQuery(['journal-images', entryId ?? ''], () => listImages(entryId!), Boolean(entryId))
export const useImageUrl = (path: string) => useQuery({ queryKey: ['signed-url', 'journal-images', path], queryFn: () => imageUrl(path), staleTime: 50 * 60 * 1000 })

export function useJournalActions() {
  const { user } = useAuth()
  const { run, toast } = useRunner([['journal'], ['journal-images']])
  return {
    save: (entry: JournalEntry | null, payload: EntryPayload) => run(() => saveEntry(entry?.id ?? null, payload)),
    remove: (entry: JournalEntry) =>
      run(async () => {
        await softDelete('journal_entries', entry.id)
        toast('Registro excluído.', 'success', { label: 'Desfazer', onClick: () => void restoreRow('journal_entries', entry.id).then(() => run(async () => true)) })
        return true
      }),
    uploadImages: (entryId: string, files: File[]) => run(async () => { for (const file of files) await uploadImage(user!.id, entryId, file) }),
    removeImage: (image: JournalImage) => run(() => removeImage(image)),
  }
}
