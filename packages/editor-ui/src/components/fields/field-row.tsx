import type { HTMLAttributes, ReactNode } from 'react'
import { ResetSlot } from './reset-slot.tsx'

type FieldRowProps = {
  label: string
  children: ReactNode
  onReset?: () => void
  rowProps?: HTMLAttributes<HTMLDivElement>
}

export function FieldRow({
  label,
  children,
  onReset,
  rowProps,
}: FieldRowProps) {
  return (
    <div
      className="
        my-3 grid grid-cols-[80px_1fr_18px] items-center gap-6 rounded-sm
        transition-colors duration-150
        hover:bg-white/4
      "
      {...rowProps}
    >
      <span className="text-muted">{label}</span>
      <span className="min-w-0">{children}</span>
      <ResetSlot onReset={onReset} />
    </div>
  )
}
