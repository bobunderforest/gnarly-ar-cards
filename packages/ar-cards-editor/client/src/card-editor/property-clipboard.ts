import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { AnyFieldSpec } from '../../../../shared/card/components'
import type { Vector3Tuple } from '../../../../shared/card/schema'

export type PropertyStruct = { [key: string]: PropertyValue }
export type PropertyValue = number | boolean | string | null | PropertyStruct

const AXIS_NAMES = ['X', 'Y', 'Z'] as const
const FEEDBACK_MS = 450
const HEX_COLOR = /^#[0-9a-f]{6}$/i

export const CLIPBOARD_HINT = 'Shift+Right-click: copy · Shift+Click: paste'

const isStruct = (value: PropertyValue): value is PropertyStruct =>
  typeof value === 'object' && value !== null

const formatNumber = (value: number) =>
  Number.isInteger(value) ? value.toFixed(1) : String(value)

const formatString = (value: string) =>
  `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

export const formatPropertyValue = (value: PropertyValue): string => {
  if (value === null) return 'None'
  if (typeof value === 'number') return formatNumber(value)
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'string') return formatString(value)
  const members = Object.entries(value).map(
    ([key, member]) => `${key}=${formatPropertyValue(member)}`,
  )
  return `(${members.join(',')})`
}

class PropertyTextReader {
  private position = 0
  private readonly text: string

  constructor(text: string) {
    this.text = text.trim()
  }

  readAll(): PropertyValue {
    const value = this.readValue()
    this.skipSpaces()
    if (this.position !== this.text.length) throw new Error('Trailing text')
    return value
  }

  private skipSpaces() {
    while (/\s/.test(this.text[this.position] ?? '')) this.position++
  }

  private readValue(): PropertyValue {
    this.skipSpaces()
    const next = this.text[this.position]
    if (next === '(') return this.readStruct()
    if (next === '"') return this.readString()
    return this.readWord()
  }

  private readStruct(): PropertyStruct {
    this.position++
    const struct: PropertyStruct = {}
    this.skipSpaces()
    while (this.text[this.position] !== ')') {
      const key = this.readKey()
      struct[key] = this.readValue()
      this.skipSpaces()
      if (this.text[this.position] === ',') this.position++
      else if (this.text[this.position] !== ')') throw new Error('Expected ,')
      this.skipSpaces()
    }
    this.position++
    return struct
  }

  private readKey() {
    this.skipSpaces()
    const match = /^[A-Za-z_][\w]*/.exec(this.text.slice(this.position))
    if (!match) throw new Error('Expected key')
    this.position += match[0].length
    this.skipSpaces()
    if (this.text[this.position] !== '=') throw new Error('Expected =')
    this.position++
    return match[0]
  }

  private readString() {
    this.position++
    let result = ''
    while (this.position < this.text.length) {
      const char = this.text[this.position++]!
      if (char === '"') return result
      result += char === '\\' ? (this.text[this.position++] ?? '') : char
    }
    throw new Error('Unclosed string')
  }

  private readWord(): PropertyValue {
    const match = /^[^,()\s]+/.exec(this.text.slice(this.position))
    if (!match) throw new Error('Expected value')
    this.position += match[0].length
    const word = match[0]
    if (word === 'True') return true
    if (word === 'False') return false
    if (word === 'None') return null
    const number = Number(word)
    return Number.isFinite(number) ? number : word
  }
}

export const parsePropertyValue = (text: string): PropertyValue | undefined => {
  try {
    return new PropertyTextReader(text).readAll()
  } catch {
    return undefined
  }
}

let lastCopiedText: string | null = null

const copyToClipboard = async (value: PropertyValue) => {
  lastCopiedText = formatPropertyValue(value)
  try {
    await navigator.clipboard.writeText(lastCopiedText)
  } catch {
    return
  }
}

const readClipboardText = async () => {
  try {
    return await navigator.clipboard.readText()
  } catch {
    return lastCopiedText
  }
}

export const vectorToStruct = (vector: Vector3Tuple): PropertyStruct =>
  Object.fromEntries(AXIS_NAMES.map((axis, index) => [axis, vector[index]!]))

export const structToVector = (value: PropertyValue): Vector3Tuple | null => {
  if (!isStruct(value)) return null
  const axes = AXIS_NAMES.map((axis) => value[axis])
  return axes.every((axis) => typeof axis === 'number')
    ? (axes as Vector3Tuple)
    : null
}

export const fieldValueFrom = (
  field: AnyFieldSpec,
  value: PropertyValue,
): { accepted: boolean; value?: unknown } => {
  switch (field.kind) {
    case 'number':
      return { accepted: typeof value === 'number', value }
    case 'boolean':
      return { accepted: typeof value === 'boolean', value }
    case 'color':
      return {
        accepted: typeof value === 'string' && HEX_COLOR.test(value),
        value,
      }
    case 'select': {
      const option = field.options.find(
        (candidate) => String(candidate.value) === String(value),
      )
      return { accepted: option !== undefined, value: option?.value }
    }
    case 'asset':
    case 'objectRef':
      return {
        accepted: value === null || typeof value === 'string',
        value,
      }
  }
}

export const fieldsFromStruct = (
  fields: AnyFieldSpec[],
  value: PropertyValue,
): Record<string, unknown> | null => {
  if (!isStruct(value)) return null
  const patch: Record<string, unknown> = {}
  for (const field of fields) {
    if (!(field.key in value)) continue
    const result = fieldValueFrom(field, value[field.key]!)
    if (result.accepted) patch[field.key] = result.value
  }
  return Object.keys(patch).length ? patch : null
}

export const fieldsToStruct = (
  fields: AnyFieldSpec[],
  values: Record<string, unknown>,
): PropertyStruct =>
  Object.fromEntries(
    fields.map((field) => [field.key, values[field.key] as PropertyValue]),
  )

type ClipboardFeedback = 'copied' | 'pasted' | 'rejected' | null

type ClipboardHandlers = {
  copy: () => PropertyValue
  paste?: (value: PropertyValue) => boolean
  pasteText?: (text: string) => boolean
}

const SECONDARY_BUTTON = 2

export const usePropertyClipboard = ({
  copy,
  paste,
  pasteText,
}: ClipboardHandlers) => {
  const [feedback, setFeedback] = useState<ClipboardFeedback>(null)
  const clearFeedback = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flash = (next: ClipboardFeedback) => {
    setFeedback(next)
    if (clearFeedback.current) clearTimeout(clearFeedback.current)
    clearFeedback.current = setTimeout(() => setFeedback(null), FEEDBACK_MS)
  }

  const swallow = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const applyPasted = (text: string) => {
    const value = parsePropertyValue(text)
    if (pasteText)
      return pasteText(typeof value === 'string' ? value : text.trim())
    return value !== undefined && paste !== undefined && paste(value)
  }

  const pasteFromClipboard = async () => {
    const text = await readClipboardText()
    flash(text !== null && applyPasted(text) ? 'pasted' : 'rejected')
  }

  return {
    title: CLIPBOARD_HINT,
    'data-clipboard': feedback ?? undefined,
    onPointerDownCapture: (event: PointerEvent) => {
      if (event.shiftKey) event.stopPropagation()
    },
    onMouseDownCapture: (event: MouseEvent) => {
      if (!event.shiftKey) return
      swallow(event)
      if (event.button !== SECONDARY_BUTTON) return
      copyToClipboard(copy())
      flash('copied')
    },
    onClickCapture: (event: MouseEvent) => {
      if (!event.shiftKey || event.button !== 0) return
      swallow(event)
      pasteFromClipboard()
    },
    onContextMenuCapture: (event: MouseEvent) => {
      if (event.shiftKey) swallow(event)
    },
  }
}
