import type { ReactNode } from 'react'
import type { PropertyValue } from '../../clipboard/property-text'
import { usePropertyClipboard } from '../../hooks/use-property-clipboard'
import { FieldRow } from './field-row'

type Props = {
  label: string
  children: ReactNode
  copy: () => PropertyValue
  paste?: (value: PropertyValue) => boolean
  pasteText?: (text: string) => boolean
}

export function ClipboardFieldRow({
  label,
  children,
  copy,
  paste,
  pasteText,
}: Props) {
  const clipboard = usePropertyClipboard({ copy, paste, pasteText })
  return (
    <FieldRow label={label} rowProps={clipboard}>
      {children}
    </FieldRow>
  )
}
