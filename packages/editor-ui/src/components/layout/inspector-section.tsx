import type { ReactNode } from 'react'

export function InspectorSection({ children }: { children: ReactNode }) {
  return <section className="border-t border-edge py-8">{children}</section>
}
