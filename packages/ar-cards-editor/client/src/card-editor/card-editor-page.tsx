import { useEffect, useState } from 'react'
import { editorApi } from '../app/api-client'
import { catalogueHref } from '../app/routes'
import { Button, ErrorBanner } from '@gnarlycode/editor-ui'
import {
  createEditorStore,
  EditorStoreContext,
  hasUnsavedChanges,
  useEditorState,
  useEditorStore,
  type EditorStore,
} from './state/editor-store'
import { EditorDock } from './editor-dock'
import { Toolbar } from './toolbar'
import { useEditorShortcuts } from './state/editor-shortcuts'

export function CardEditorPage({ cardId }: { cardId: string }) {
  const [store, setStore] = useState<EditorStore | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([editorApi.getCard(cardId), editorApi.listAssets()])
      .then(([details, assets]) => setStore(createEditorStore(details, assets)))
      .catch((reason: Error) => setError(reason.message))
  }, [cardId])

  if (error)
    return (
      <div className="mx-auto max-w-[1100px] px-16 py-24">
        <ErrorBanner>{error}</ErrorBanner>
        <a href={catalogueHref}>← Back to cards</a>
      </div>
    )
  if (!store)
    return <p className="mt-[30vh] text-center text-muted">Loading {cardId}…</p>

  return (
    <EditorStoreContext.Provider value={store}>
      <CardEditorLayout store={store} />
    </EditorStoreContext.Provider>
  )
}

function CardEditorLayout({ store }: { store: EditorStore }) {
  useEditorShortcuts()
  useWarnBeforeLeavingUnsaved(store)
  return (
    <div className="grid h-screen grid-rows-[auto_minmax(0,1fr)_auto]">
      <Toolbar />
      <EditorDock />
      <StatusBar />
    </div>
  )
}

function StatusBar() {
  const store = useEditorStore()
  const drawerOpen = useEditorState((state) => state.contentDrawerOpen)
  return (
    <footer
      className="
        flex items-center gap-8 border-t border-edge bg-panel px-6 py-2
      "
    >
      <Button
        active={drawerOpen}
        className="bg-transparent px-10 py-2 text-label"
        title="Content drawer (Ctrl+Space)"
        onClick={store.toggleContentDrawer}
      >
        ▤ Content Drawer
      </Button>
    </footer>
  )
}

const useWarnBeforeLeavingUnsaved = (store: EditorStore) => {
  useEffect(() => {
    const warnIfUnsaved = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChanges(store.getState())) event.preventDefault()
    }
    addEventListener('beforeunload', warnIfUnsaved)
    return () => removeEventListener('beforeunload', warnIfUnsaved)
  }, [store])
}
