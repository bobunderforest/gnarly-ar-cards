const NONE_VALUE = ''

export type SelectOption = { value: string; label: string }

type SelectProps = {
  value: string | null
  options: SelectOption[]
  noneLabel?: string
  onChange: (value: string | null) => void
}

export function Select({ value, options, noneLabel, onChange }: SelectProps) {
  const allowsNone = noneLabel !== undefined
  return (
    <select
      className="w-full min-w-0 rounded-md border border-edge bg-bg px-6 py-3"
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
