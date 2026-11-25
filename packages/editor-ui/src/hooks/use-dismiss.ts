import { useEffect, type RefObject } from 'react'

export const useDismiss = (
  insideRefs: RefObject<HTMLElement | null>[],
  isOpen: boolean,
  onDismiss: () => void,
) => {
  useEffect(() => {
    if (!isOpen) return
    const dismissOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      const isInside = insideRefs.some((ref) => ref.current?.contains(target))
      if (!isInside) onDismiss()
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [insideRefs, isOpen, onDismiss])
}
