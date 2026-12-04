/** Arcos concêntricos: ecoam o anel da marca e dão textura discreta a painéis. */
export function ArcsPattern({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true" className={className}>
      {[60, 100, 140, 180, 220, 260].map((r) => (
        <circle key={r} cx="400" cy="400" r={r} stroke="currentColor" strokeWidth="1.5" />
      ))}
    </svg>
  )
}
