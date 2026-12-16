import { useCallback, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HexColorInput, HexColorPicker } from 'react-colorful'
import { useAnchoredPosition } from '../../hooks/use-anchored-position.ts'
import { useDismiss } from '../../hooks/use-dismiss.ts'
import { cns } from '../../utils/classnames.ts'

const SHORT_HEX = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i

const toLongHex = (hex: string) =>
  hex
    .replace(
      SHORT_HEX,
      (_, red, green, blue) => `#${red}${red}${green}${green}${blue}${blue}`,
    )
    .toLowerCase()

type ColorInputProps = {
  value: string
  onChange: (value: string) => void
}

export function ColorInput({ value, onChange }: ColorInputProps) {
  const [isOpen, setIsOpen] = useState(false)
  const swatchRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const insideRefs = useMemo(() => [swatchRef, popoverRef], [])
  const close = useCallback(() => setIsOpen(false), [])
  useDismiss(insideRefs, isOpen, close)
  const position = useAnchoredPosition(swatchRef, popoverRef, isOpen)
  const changeColor = (hex: string) => onChange(toLongHex(hex))

  return (
    <>
      <button
        ref={swatchRef}
        type="button"
        aria-label="Pick color"
        aria-expanded={isOpen}
        className="
          h-20 w-48 rounded-sm border border-field-edge bg-field p-2
          align-middle
          hover:border-field-edge-hover
          focus-visible:outline-2 focus-visible:outline-offset-1
          focus-visible:outline-accent
        "
        onClick={() => setIsOpen((open) => !open)}
      >
        <span
          className="block size-full rounded-xs"
          style={{ background: value }}
        />
      </button>
      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            className={cns(
              `
                fixed z-50 flex w-180 flex-col gap-6 rounded-lg border
                border-edge bg-panel-raised p-6
                shadow-[0_8px_24px_rgb(0_0_0/0.5)]
              `,
              !position && 'invisible',
            )}
            style={position ?? undefined}
          >
            <HexColorPicker
              className="ui-color-picker"
              color={value}
              onChange={changeColor}
            />
            <HexColorInput
              className="
                w-full rounded-sm border border-field-edge bg-field px-6 py-3
                uppercase tabular-nums outline-none
                focus:border-accent
              "
              color={value}
              prefixed
              onChange={changeColor}
            />
          </div>,
          document.body,
        )}
    </>
  )
}
