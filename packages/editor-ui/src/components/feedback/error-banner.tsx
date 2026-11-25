import type { ReactNode } from 'react'

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-danger bg-danger-surface px-12 py-8">
      {children}
    </p>
  )
}
