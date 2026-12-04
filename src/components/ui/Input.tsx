import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export const inputClasses =
  'block min-h-11 w-full sm:min-h-10 rounded-lg border border-border bg-bg/60 px-3 text-sm text-text ' +
  'placeholder:text-muted/70 aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:opacity-60'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputClasses, className)} {...props} />
})
