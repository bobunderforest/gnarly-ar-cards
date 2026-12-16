import { formatPropertyValue, type PropertyValue } from './property-text.ts'

let lastCopiedText: string | null = null

export const copyToClipboard = async (value: PropertyValue) => {
  lastCopiedText = formatPropertyValue(value)
  try {
    await navigator.clipboard.writeText(lastCopiedText)
  } catch {
    return
  }
}

export const readClipboardText = async () => {
  try {
    return await navigator.clipboard.readText()
  } catch {
    return lastCopiedText
  }
}
