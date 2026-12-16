import {
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { IconButton } from '../controls/icon-button.tsx'

type Props = {
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
  initialFocus?: RefObject<HTMLElement | null>
}

export function Dialog({
  title,
  children,
  footer,
  onClose,
  onSubmit,
  initialFocus,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialog.current?.showModal()
    initialFocus?.current?.focus()
  }, [initialFocus])

  const content = (
    <>
      <header className="flex items-center justify-between px-16 py-12">
        <h2 className="m-0 text-title">{title}</h2>
        <IconButton type="button" aria-label="Close" onClick={onClose}>
          ×
        </IconButton>
      </header>
      <div className="px-16 pt-4 pb-16">{children}</div>
      {footer && (
        <footer
          className="
            flex items-center justify-end gap-8 border-t border-edge px-16 py-12
          "
        >
          {footer}
        </footer>
      )}
    </>
  )

  return (
    <dialog
      ref={dialog}
      className="
        m-auto w-[min(480px,calc(100vw-32px))] rounded-[8px] border border-edge
        bg-panel p-0 text-text
        backdrop:bg-black/55
      "
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      {onSubmit ? <form onSubmit={onSubmit}>{content}</form> : content}
    </dialog>
  )
}
