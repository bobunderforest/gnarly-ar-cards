type CheckboxProps = {
  value: boolean
  onChange: (value: boolean) => void
}

export function Checkbox({ value, onChange }: CheckboxProps) {
  return (
    <input
      type="checkbox"
      className="
        ui-checkbox relative ml-1 size-14 flex-none cursor-pointer
        appearance-none rounded-xs border border-checkbox-edge bg-checkbox
        align-middle shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]
        transition-[border-color] duration-100
        hover:border-checkbox-edge-hover
        focus-visible:outline-2 focus-visible:outline-offset-1
        focus-visible:outline-accent
        active:bg-checkbox-pressed
      "
      checked={value}
      onChange={(event) => onChange(event.target.checked)}
    />
  )
}
