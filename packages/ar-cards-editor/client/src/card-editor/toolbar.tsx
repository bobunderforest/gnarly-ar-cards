import type { MouseEvent } from 'react'
import { catalogueHref } from '../app/routes'
import { SettingsButton } from '../settings/settings-button'
import {
  Button,
  ButtonGroup,
  SegmentedControl,
  type SegmentOption,
} from '@gnarlycode/editor-ui'
import {
  canRedo,
  canUndo,
  hasUnsavedChanges,
  useEditorState,
  useEditorStore,
  type GizmoMode,
} from './state/editor-store'

const gizmoModes: SegmentOption<GizmoMode>[] = [
  { value: 'translate', label: 'Move', title: 'Move (W)' },
  { value: 'rotate', label: 'Rotate', title: 'Rotate (E)' },
  { value: 'scale', label: 'Scale', title: 'Scale (R)' },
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
    <header
      className="
        flex items-center gap-12 border-b border-edge bg-panel px-12 py-6
      "
    >
      <a href={catalogueHref} onClick={confirmLeaveIfUnsaved}>
        ← Cards
      </a>
      <strong>{title}</strong>
      <SegmentedControl
        options={gizmoModes}
        value={gizmoMode}
        onChange={store.setGizmoMode}
      />
      <ButtonGroup>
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
      </ButtonGroup>
      <span className="flex-1" />
      {saveError && <span className="text-danger">{saveError}</span>}
      <Button
        variant="primary"
        disabled={saving || !unsaved}
        title="Save (Ctrl+S)"
        onClick={store.save}
      >
        {saving ? 'Saving…' : unsaved ? 'Save •' : 'Saved'}
      </Button>
      <SettingsButton />
    </header>
  )
}
