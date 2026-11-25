import {
  DockLayout,
  FIXED_DOCK_TAB,
  resizeDockGroup,
  type DockviewApi,
} from '@gnarlycode/editor-ui'
import { useEffect, useState } from 'react'
import { ContentDrawer } from '../content-drawer/content-drawer'
import { useEditorState, useEditorStore } from './state/editor-store'
import { HierarchyPanel } from './hierarchy/hierarchy-panel'
import { InspectorPanel } from './inspector/inspector-panel'
import { Viewport } from './viewport/viewport'

const LAYOUT_STORAGE_KEY = 'ar-cards-editor:dock-layout'
const DRAWER_PANEL_ID = 'content'

const panels = {
  hierarchy: HierarchyPanel,
  viewport: Viewport,
  inspector: InspectorPanel,
  [DRAWER_PANEL_ID]: EditorContentDrawer,
}

const addDefaultLayout = (api: DockviewApi) => {
  api.addPanel({
    id: 'viewport',
    component: 'viewport',
    title: 'Viewport',
    tabComponent: FIXED_DOCK_TAB,
    renderer: 'always',
  })
  api.addPanel({
    id: 'hierarchy',
    component: 'hierarchy',
    title: 'Hierarchy',
    tabComponent: FIXED_DOCK_TAB,
    position: { referencePanel: 'viewport', direction: 'left' },
    minimumWidth: 140,
  })
  api.addPanel({
    id: 'inspector',
    component: 'inspector',
    title: 'Inspector',
    tabComponent: FIXED_DOCK_TAB,
    position: { referencePanel: 'viewport', direction: 'right' },
    minimumWidth: 260,
  })
  resizeDockGroup(api, 'hierarchy', { width: 220 })
  resizeDockGroup(api, 'inspector', { width: 340 })
}

const addDrawerPanel = (api: DockviewApi) => {
  api.addPanel({
    id: DRAWER_PANEL_ID,
    component: DRAWER_PANEL_ID,
    title: 'Content Drawer',
    position: { direction: 'below' },
    minimumHeight: 120,
  })
  resizeDockGroup(api, DRAWER_PANEL_ID, { height: 240 })
}

const syncDrawerPanel = (api: DockviewApi, drawerOpen: boolean) => {
  const drawerPanel = api.getPanel(DRAWER_PANEL_ID)
  if (drawerOpen && !drawerPanel) addDrawerPanel(api)
  if (!drawerOpen && drawerPanel) drawerPanel.api.close()
}

export function EditorDock() {
  const store = useEditorStore()
  const drawerOpen = useEditorState((state) => state.contentDrawerOpen)
  const [api, setApi] = useState<DockviewApi | null>(null)

  const onReady = (readyApi: DockviewApi, restored: boolean) => {
    const layoutHasDrawer = readyApi.getPanel(DRAWER_PANEL_ID) !== undefined
    const drawerDisagrees =
      layoutHasDrawer !== store.getState().contentDrawerOpen
    if (restored && drawerDisagrees) store.toggleContentDrawer()
    setApi(readyApi)
  }

  useEffect(() => {
    if (api) syncDrawerPanel(api, drawerOpen)
  }, [api, drawerOpen])

  useEffect(() => {
    if (!api) return
    const removeSubscription = api.onDidRemovePanel((panel) => {
      const closedOpenDrawer =
        panel.id === DRAWER_PANEL_ID && store.getState().contentDrawerOpen
      if (closedOpenDrawer) store.toggleContentDrawer()
    })
    return () => removeSubscription.dispose()
  }, [api, store])

  return (
    <DockLayout
      storageKey={LAYOUT_STORAGE_KEY}
      panels={panels}
      createDefaultLayout={addDefaultLayout}
      onReady={onReady}
    />
  )
}

function EditorContentDrawer() {
  const store = useEditorStore()
  const assets = useEditorState((state) => state.assets)
  return (
    <ContentDrawer
      className="h-full min-h-0 rounded-none border-0"
      assets={assets}
      onAssetsChange={store.setAssets}
      onAssetDragChange={store.setDraggedAssetKind}
      onClose={store.toggleContentDrawer}
    />
  )
}
