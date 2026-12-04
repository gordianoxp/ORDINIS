import { z } from 'zod'
import { isISODate } from '@/lib/dates'
import { parseMoney } from '../lib/financeStats'
import type { Transaction } from '../types'

export const txFormSchema = z
  .object({
    type: z.enum(['income', 'expense']),
    amount: z.string().refine((v) => parseMoney(v) !== null, 'Informe um valor maior que zero (ex.: 1.234,56).'),
    date: z.string().refine(isISODate, 'Data inválida.'),
    categoryId: z.string(),
    newCategoryName: z.string().trim().max(60),
    description: z.string().max(200, 'A descrição deve ter no máximo 200 caracteres.'),
    repeat: z.boolean(),
    frequency: z.enum(['weekly', 'monthly', 'yearly']),
    endDate: z.string().refine((v) => v === '' || isISODate(v), 'Data inválida.'),
  })
  .superRefine((v, ctx) => {
    if (v.categoryId === 'new' && !v.newCategoryName) ctx.addIssue({ code: 'custom', path: ['newCategoryName'], message: 'Dê um nome à categoria.' })
    if (v.repeat && v.endDate && v.endDate < v.date) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'O fim deve ser depois da data inicial.' })
  })

export type TxFormValues = z.infer<typeof txFormSchema>

export const txToForm = (tx: Transaction | null, today: string, type: 'income' | 'expense' = 'expense'): TxFormValues => ({
  type: tx?.type ?? type,
  amount: tx ? String(tx.amount).replace('.', ',') : '',
  date: tx?.tx_date ?? today,
  categoryId: tx?.category_id ?? 'none',
  newCategoryName: '',
  description: tx?.description ?? '',
  repeat: false,
  frequency: 'monthly',
  endDate: '',
})
