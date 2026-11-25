import type { SliderRange } from '../../types'
import { ScrubNumberField } from './scrub-number-field'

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
