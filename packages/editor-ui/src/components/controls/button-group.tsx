import type { ReactNode } from 'react'

export function ButtonGroup({ children }: { children: ReactNode }) {
  return (
    <div
      className="
        flex
        [&>button]:rounded-none
        [&>button:first-child]:rounded-l-md
        [&>button:last-child]:rounded-r-md
      "
    >
      {children}
    </div>
  )
}
