import { useHotkeys, type Hotkey } from '@gnarlycode/editor-ui'
import { useEditorStore, type GizmoMode } from './editor-store'

const gizmoModeByKey: Record<string, GizmoMode> = {
  w: 'translate',
  e: 'rotate',
  r: 'scale',
}

export const useEditorShortcuts = () => {
  const store = useEditorStore()

  const removeSelected = () => {
    const { selectedId } = store.getState()
    if (selectedId) store.removeObject(selectedId)
  }

  const gizmoHotkeys: Hotkey[] = Object.entries(gizmoModeByKey).map(
    ([keys, mode]) => ({ keys, run: () => store.setGizmoMode(mode) }),
  )

  useHotkeys([
    {
      keys: 'ctrl+space',
      run: store.toggleContentDrawer,
      whileTyping: true,
      preventDefault: true,
    },
    { keys: 'mod+s', run: store.save, whileTyping: true, preventDefault: true },
    { keys: 'mod+z', run: store.undo, preventDefault: true },
    { keys: 'mod+y', run: store.redo, preventDefault: true },
    { keys: 'mod+shift+z', run: store.redo, preventDefault: true },
    ...gizmoHotkeys,
    { keys: 'delete', run: removeSelected },
    { keys: 'escape', run: () => store.select(null) },
  ])
}
