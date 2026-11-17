import type { HTMLAttributes, ReactNode } from 'react'
import type { SliderRange } from '../../../../shared/card/components'
import { ScrubNumberField } from './scrub-number-field'

const NONE_VALUE = ''

export function FieldRow({
  label,
  children,
  onReset,
  rowProps,
}: {
  label: string
  children: ReactNode
  onReset?: () => void
  rowProps?: HTMLAttributes<HTMLDivElement>
}) {
  return (
    <div className="field-row" {...rowProps}>
      <span className="field-label">{label}</span>
      <span className="field-control">{children}</span>
      <span className="reset-slot">
        {onReset && (
          <button
            className="reset-button"
            title="Reset to default"
            onClick={onReset}
          >
            ↺
          </button>
        )}
      </span>
    </div>
  )
}

type NumberSliderProps = SliderRange & {
  label: string
  value: number
  onChange: (value: number) => void
}

export function NumberSlider({
  label,
  value,
  onChange,
  ...range
}: NumberSliderProps) {
  return (
    <ScrubNumberField
      label={label}
      value={value}
      slider={range}
      onChange={onChange}
    />
  )
}

export function ColorInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <input
      type="color"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export function Checkbox({
  value,
  onChange,
}: {
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <input
      type="checkbox"
      checked={value}
      onChange={(event) => onChange(event.target.checked)}
    />
  )
}

export type SelectOption = { value: string; label: string }

export function Select({
  value,
  options,
  noneLabel,
  onChange,
}: {
  value: string | null
  options: SelectOption[]
  noneLabel?: string
  onChange: (value: string | null) => void
}) {
  const allowsNone = noneLabel !== undefined
  return (
    <select
      value={value ?? NONE_VALUE}
      onChange={(event) =>
        onChange(event.target.value === NONE_VALUE ? null : event.target.value)
      }
    >
      {allowsNone && <option value={NONE_VALUE}>{noneLabel}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
