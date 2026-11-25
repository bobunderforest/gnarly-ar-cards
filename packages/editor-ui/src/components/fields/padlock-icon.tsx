export function PadlockIcon({ locked }: { locked: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d={
          locked
            ? 'M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5'
            : 'M3.5 5.5V4a2.5 2.5 0 0 1 5 0'
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect x="2" y="5.5" width="8" height="5.5" rx="1" fill="currentColor" />
    </svg>
  )
}
