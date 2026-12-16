import type { ReactNode } from 'react'
import { cns } from '../../utils/classnames.ts'
import { buttonLookClass } from './button.tsx'

type Props = {
  children: ReactNode
  accept?: string
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
}

export function FileButton({
  children,
  accept,
  multiple = false,
  disabled = false,
  onFiles,
}: Props) {
  return (
    <label
      className={cns(
        buttonLookClass,
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      {children}
      <input
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          if (files.length) onFiles(files)
        }}
      />
    </label>
  )
}
