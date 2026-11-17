import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { SliderRange } from '../../../../shared/card/components'

const DRAG_START_THRESHOLD_PX = 3
const FINE_DRAG_MULTIPLIER = 0.1
const DISPLAY_DECIMALS = 4

export const decimalsOf = (step: number) =>
  Math.max(0, -Math.floor(Math.log10(step)) + 1)

export const roundTo = (value: number, decimals: number) =>
  Number(value.toFixed(decimals))

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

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

type Props = {
  label: string
  value: number
  onChange: (value: number) => void
  slider?: SliderRange
  dragStepPerPixel?: number
  unitSuffix?: string
  accentClassName?: string
}

export function ScrubNumberField({
  label,
  value,
  onChange,
  slider,
  dragStepPerPixel,
  unitSuffix,
  accentClassName = '',
}: Props) {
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
      className={[
        'scrub-field',
        accentClassName,
        slider ? 'slider' : '',
        isTyping ? 'typing' : '',
      ].join(' ')}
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
