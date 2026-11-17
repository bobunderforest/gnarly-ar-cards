import type { MouseEvent } from 'react'
import { catalogueHref } from '../routes'
import { SettingsButton } from '../settings/settings-button'
import {
  canRedo,
  canUndo,
  hasUnsavedChanges,
  useEditorState,
  useEditorStore,
  type GizmoMode,
} from './editor-store'

const gizmoModes: { mode: GizmoMode; label: string; key: string }[] = [
  { mode: 'translate', label: 'Move', key: 'W' },
  { mode: 'rotate', label: 'Rotate', key: 'E' },
  { mode: 'scale', label: 'Scale', key: 'R' },
]

export function Toolbar() {
  const store = useEditorStore()
  const title = useEditorState((state) => state.card.title || state.card.id)
  const gizmoMode = useEditorState((state) => state.gizmoMode)
  const unsaved = useEditorState(hasUnsavedChanges)
  const saving = useEditorState((state) => state.saving)
  const saveError = useEditorState((state) => state.saveError)
  const undoable = useEditorState(canUndo)
  const redoable = useEditorState(canRedo)

  const confirmLeaveIfUnsaved = (event: MouseEvent) => {
    if (unsaved && !confirm('Leave without saving?')) event.preventDefault()
  }

  return (
    <header className="toolbar">
      <a href={catalogueHref} onClick={confirmLeaveIfUnsaved}>
        ← Cards
      </a>
      <strong className="toolbar-title">{title}</strong>
      <div className="segmented">
        {gizmoModes.map(({ mode, label, key }) => (
          <button
            key={mode}
            className={mode === gizmoMode ? 'active' : ''}
            title={`${label} (${key})`}
            onClick={() => store.setGizmoMode(mode)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="segmented">
        <button
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={!undoable}
          onClick={store.undo}
        >
          ↶
        </button>
        <button
          title="Redo (Ctrl+Y, Ctrl+Shift+Z)"
          aria-label="Redo"
          disabled={!redoable}
          onClick={store.redo}
        >
          ↷
        </button>
      </div>
      <span className="toolbar-spacer" />
      {saveError && <span className="error-text">{saveError}</span>}
      <button
        className="primary"
        disabled={saving || !unsaved}
        title="Save (Ctrl+S)"
        onClick={store.save}
      >
        {saving ? 'Saving…' : unsaved ? 'Save •' : 'Saved'}
      </button>
      <SettingsButton />
    </header>
  )
}
