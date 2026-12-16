import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import {
  parsePropertyValue,
  type PropertyValue,
} from '../clipboard/property-text.ts'
import {
  copyToClipboard,
  readClipboardText,
} from '../clipboard/system-clipboard.ts'

const FEEDBACK_MS = 450

export const CLIPBOARD_HINT = 'Shift+Right-click: copy · Shift+Click: paste'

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
