import type { ReactNode } from 'react'
import { ButtonGroup } from './button-group.tsx'

export type SegmentOption<Value extends string> = {
  value: Value
  label: ReactNode
  title?: string
}

type Props<Value extends string> = {
  options: SegmentOption<Value>[]
  value: Value
  onChange: (value: Value) => void
}

export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
}: Props<Value>) {
  return (
    <ButtonGroup>
      {options.map((option) => (
        <button
          key={option.value}
          className={
            option.value === value ? 'border-accent bg-accent' : undefined
          }
          title={option.title}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </ButtonGroup>
  )
}
