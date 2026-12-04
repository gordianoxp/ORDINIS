/** Antecedência dos lembretes (em minutos), compartilhada por tarefas e eventos. */
export const REMINDER_OPTIONS = [
  { value: '', label: 'Sem lembrete' },
  { value: '0', label: 'Na hora' },
  { value: '10', label: '10 minutos antes' },
  { value: '60', label: '1 hora antes' },
  { value: '1440', label: '1 dia antes' },
] as const

export const reminderToValue = (minutes: number | null | undefined): string => (minutes == null ? '' : String(minutes))
export const valueToReminder = (value: string): number | null => (value === '' ? null : Number(value))
