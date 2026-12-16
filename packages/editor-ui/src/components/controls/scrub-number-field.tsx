import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { Axis, SliderRange } from '../../types.ts'
import { cns } from '../../utils/classnames.ts'
import { clamp, decimalsOf, roundTo } from '../../utils/numbers.ts'

const axisAccentClass: Record<Axis, string> = {
  x: 'border-l-3 border-l-axis-x',
  y: 'border-l-3 border-l-axis-y',
  z: 'border-l-3 border-l-axis-z',
}

const sliderFillClass =
  '[--fill-color:var(--color-slider-fill)] hover:[--fill-color:var(--color-slider-fill-hover)] bg-[linear-gradient(to_right,var(--fill-color)_var(--slider-fill),transparent_var(--slider-fill))]'

const DRAG_START_THRESHOLD_PX = 3
const FINE_DRAG_MULTIPLIER = 0.1
const DISPLAY_DECIMALS = 4

const formatForDisplay = (value: number, unitSuffix?: string) => {
  const rounded = roundTo(value, DISPLAY_DECIMALS)
  const text = Number.isInteger(rounded) ? rounded.toFixed(1) : String(rounded)
  return unitSuffix ? `${text} ${unitSuffix}` : text
}

const parseTypedNumber = (text: string) => {
  const parsed = Number(text.replace(/[^\d.eE+-]/g, ''))
  return text.trim() !== '' && Number.isFinite(parsed) ? parsed : null
}

const lockPointerForEndlessDrag = (element: HTMLElement) => {
  const keepScrubbingWithoutLock = () => {}
  Promise.resolve(element.requestPointerLock?.()).catch(
    keepScrubbingWithoutLock,
  )
}

const fillPercent = (value: number, { min, max }: SliderRange) =>
  `${clamp((value - min) / (max - min), 0, 1) * 100}%`

type DragGesture = {
  pointerId: number
  value: number
  stepPerPixel: number
  travelledPx: number
  isScrubbing: boolean
}

type ScrubNumberFieldProps = {
  label: string
  value: number
  onChange: (value: number) => void
  slider?: SliderRange
  dragStepPerPixel?: number
  unitSuffix?: string
  axis?: Axis
}

export function ScrubNumberField({
  label,
  value,
  onChange,
  slider,
  dragStepPerPixel,
  unitSuffix,
  axis,
}: ScrubNumberFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const drag = useRef<DragGesture | null>(null)
  const discardTyping = useRef(false)
  const [typedText, setTypedText] = useState<string | null>(null)
  const isTyping = typedText !== null
  const decimals = decimalsOf(slider?.step ?? dragStepPerPixel ?? 0.01)

  const stepPerPixelFor = (field: HTMLElement) =>
    slider
      ? (slider.max - slider.min) / field.getBoundingClientRect().width
      : (dragStepPerPixel ?? 0.01)

  const startDrag = (event: PointerEvent<HTMLInputElement>) => {
    if (isTyping || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      pointerId: event.pointerId,
      value,
      stepPerPixel: stepPerPixelFor(event.currentTarget),
      travelledPx: 0,
      isScrubbing: false,
    }
  }

  const scrub = (event: PointerEvent<HTMLInputElement>) => {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    gesture.travelledPx += Math.abs(event.movementX)
    if (!gesture.isScrubbing) {
      if (gesture.travelledPx < DRAG_START_THRESHOLD_PX) return
      gesture.isScrubbing = true
      lockPointerForEndlessDrag(event.currentTarget)
    }
    const speed = event.shiftKey ? FINE_DRAG_MULTIPLIER : 1
    gesture.value += event.movementX * gesture.stepPerPixel * speed
    if (slider) gesture.value = clamp(gesture.value, slider.min, slider.max)
    onChange(roundTo(gesture.value, decimals))
  }

  const endDrag = (event: PointerEvent<HTMLInputElement>) => {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    drag.current = null
    if (gesture.isScrubbing) document.exitPointerLock?.()
    else inputRef.current?.focus()
  }

  useLayoutEffect(() => {
    if (isTyping) inputRef.current?.select()
  }, [isTyping])

  const startTyping = () => {
    discardTyping.current = false
    setTypedText(String(roundTo(value, DISPLAY_DECIMALS)))
  }

  const finishTyping = () => {
    const typed = typedText === null ? null : parseTypedNumber(typedText)
    if (!discardTyping.current && typed !== null && typed !== value)
      onChange(typed)
    setTypedText(null)
  }

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') discardTyping.current = true
    if (event.key === 'Enter' || event.key === 'Escape')
      event.currentTarget.blur()
  }

  const sliderFill =
    slider && !isTyping
      ? ({ '--slider-fill': fillPercent(value, slider) } as CSSProperties)
      : undefined

  return (
    <input
      ref={inputRef}
      className={cns(
        `
          w-full min-w-0 cursor-ew-resize rounded-sm border border-field-edge
          bg-field py-3 pr-6 pl-8 tabular-nums outline-none select-none
          hover:border-field-edge-hover
        `,
        axis && axisAccentClass[axis],
        slider && sliderFillClass,
        isTyping &&
          `
            cursor-text border-accent select-text
            hover:border-accent
          `,
      )}
      style={sliderFill}
      aria-label={label}
      inputMode="decimal"
      readOnly={!isTyping}
      value={typedText ?? formatForDisplay(value, unitSuffix)}
      onMouseDown={(event) => !isTyping && event.preventDefault()}
      onPointerDown={startDrag}
      onPointerMove={scrub}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onFocus={startTyping}
      onBlur={finishTyping}
      onKeyDown={handleKey}
      onChange={(event) => setTypedText(event.target.value)}
    />
  )
}
