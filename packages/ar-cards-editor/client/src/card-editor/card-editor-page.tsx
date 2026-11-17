import { useEffect, useState } from 'react'
import { editorApi } from '../api-client'
import { catalogueHref } from '../routes'
import {
  createEditorStore,
  EditorStoreContext,
  hasUnsavedChanges,
  useEditorState,
  useEditorStore,
  type EditorStore,
} from './editor-store'
import { HierarchyPanel } from './hierarchy-panel'
import { InspectorPanel } from './inspector-panel'
import { Toolbar } from './toolbar'
import { Viewport } from './viewport'
import { useEditorShortcuts } from './editor-shortcuts'
import { ContentDrawer } from '../content-drawer/content-drawer'
import {
  PanelSplitter,
  usePanelSizes,
  type ResizablePanel,
} from './panel-layout'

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
      <div className="catalogue">
        <p className="error-banner">{error}</p>
        <a href={catalogueHref}>← Back to cards</a>
      </div>
    )
  if (!store) return <p className="muted centered">Loading {cardId}…</p>

  return (
    <EditorStoreContext.Provider value={store}>
      <CardEditorLayout store={store} />
    </EditorStoreContext.Provider>
  )
}

function CardEditorLayout({ store }: { store: EditorStore }) {
  useEditorShortcuts()
  useWarnBeforeLeavingUnsaved(store)
  const drawerOpen = useEditorState((state) => state.contentDrawerOpen)
  const { sizes, resize, persist, layoutStyle } = usePanelSizes()
  const splitter = (panel: ResizablePanel) => (
    <PanelSplitter
      panel={panel}
      size={sizes[panel]}
      onResize={resize}
      onResizeEnd={persist}
    />
  )
  return (
    <div
      className={`card-editor ${drawerOpen ? 'with-drawer' : ''}`}
      style={layoutStyle}
    >
      <Toolbar />
      <HierarchyPanel />
      <Viewport />
      <InspectorPanel />
      {splitter('hierarchy')}
      {splitter('inspector')}
      {drawerOpen && (
        <>
          <EditorContentDrawer store={store} />
          {splitter('drawer')}
        </>
      )}
      <StatusBar />
    </div>
  )
}

function StatusBar() {
  const store = useEditorStore()
  const drawerOpen = useEditorState((state) => state.contentDrawerOpen)
  return (
    <footer className="status-bar">
      <button
        className={`status-button ${drawerOpen ? 'active-toggle' : ''}`}
        title="Content drawer (Ctrl+Space)"
        onClick={store.toggleContentDrawer}
      >
        ▤ Content Drawer
      </button>
    </footer>
  )
}

function EditorContentDrawer({ store }: { store: EditorStore }) {
  const assets = useEditorState((state) => state.assets)
  return (
    <ContentDrawer
      assets={assets}
      onAssetsChange={store.setAssets}
      onAssetDragChange={store.setDraggedAssetKind}
      onClose={store.toggleContentDrawer}
    />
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
