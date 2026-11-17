import { useEffect } from 'react'
import { useEditorStore, type GizmoMode } from './editor-store'

const gizmoModeByKey: Record<string, GizmoMode> = {
  w: 'translate',
  e: 'rotate',
  r: 'scale',
}

const isTypingInField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))

export const useEditorShortcuts = () => {
  const store = useEditorStore()

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const isSaveShortcut =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's'
      const isContentDrawerShortcut = event.ctrlKey && event.code === 'Space'
      if (isContentDrawerShortcut) {
        event.preventDefault()
        store.toggleContentDrawer()
        return
      }
      const commandKey = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()
      const isUndo = commandKey && key === 'z' && !event.shiftKey
      const isRedo =
        commandKey && (key === 'y' || (key === 'z' && event.shiftKey))
      if ((isUndo || isRedo) && !isTypingInField(event.target)) {
        event.preventDefault()
        if (isUndo) store.undo()
        else store.redo()
        return
      }
      if (isSaveShortcut) {
        event.preventDefault()
        store.save()
        return
      }
      if (isTypingInField(event.target) || event.ctrlKey || event.metaKey)
        return

      const gizmoMode = gizmoModeByKey[event.key.toLowerCase()]
      if (gizmoMode) store.setGizmoMode(gizmoMode)

      const { selectedId } = store.getState()
      if (event.key === 'Delete' && selectedId) store.removeObject(selectedId)
      if (event.key === 'Escape') store.select(null)
    }
    addEventListener('keydown', handleKey)
    return () => removeEventListener('keydown', handleKey)
  }, [store])
}
