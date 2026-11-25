import { useState, type InputHTMLAttributes } from 'react'

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'onBlur' | 'onKeyDown'
> & {
  value: string
  onCommit: (value: string) => void
  onCancel?: () => void
  normalize?: (text: string) => string
}

const keepText = (text: string) => text

export function CommitInput({
  value,
  onCommit,
  onCancel,
  normalize = keepText,
  ...inputProps
}: Props) {
  const [draft, setDraft] = useState(value)
  const [draftSource, setDraftSource] = useState(value)

  if (draftSource !== value) {
    setDraftSource(value)
    setDraft(value)
  }

  const commit = () => {
    const committed = draft.trim()
    if (committed !== value) onCommit(committed)
  }

  return (
    <input
      {...inputProps}
      value={draft}
      onChange={(event) => setDraft(normalize(event.target.value))}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(value)
          onCancel?.()
        }
      }}
    />
  )
}
