import {
  DockviewDefaultTab,
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type DockviewTheme,
  type IDockviewPanelHeaderProps,
  type IDockviewPanelProps,
  type SerializedDockview,
} from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
import type { FunctionComponent } from 'react'
import { cns } from '../../utils/classnames.ts'

export type { DockviewApi, IDockviewPanelProps } from 'dockview-react'

export const FIXED_DOCK_TAB = 'fixed'

const dockTheme: DockviewTheme = {
  name: 'editor-ui',
  className: 'dockview-theme-dark editor-dock',
  colorScheme: 'dark',
}

const tabComponents = {
  [FIXED_DOCK_TAB]: (props: IDockviewPanelHeaderProps) => (
    <DockviewDefaultTab {...props} hideClose />
  ),
}

const readStoredLayout = (storageKey: string): SerializedDockview | null => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  } catch {
    return null
  }
}

const storeLayout = (api: DockviewApi, storageKey: string) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(api.toJSON()))
  } catch {
    return
  }
}

const restoreLayout = (api: DockviewApi, storageKey: string) => {
  const stored = readStoredLayout(storageKey)
  if (!stored) return false
  try {
    api.fromJSON(stored)
    return true
  } catch {
    api.clear()
    return false
  }
}

export const resizeDockGroup = (
  api: DockviewApi,
  panelId: string,
  size: { width?: number; height?: number },
) => api.getPanel(panelId)?.group.api.setSize(size)

type Props = {
  storageKey: string
  panels: Record<string, FunctionComponent<IDockviewPanelProps>>
  createDefaultLayout: (api: DockviewApi) => void
  onReady?: (api: DockviewApi, restored: boolean) => void
  className?: string
}

export function DockLayout({
  storageKey,
  panels,
  createDefaultLayout,
  onReady,
  className,
}: Props) {
  const handleReady = ({ api }: DockviewReadyEvent) => {
    const restored = restoreLayout(api, storageKey)
    if (!restored) createDefaultLayout(api)
    api.onDidLayoutChange(() => storeLayout(api, storageKey))
    onReady?.(api, restored)
  }

  return (
    <DockviewReact
      className={cns('min-h-0', className)}
      theme={dockTheme}
      components={panels}
      tabComponents={tabComponents}
      onReady={handleReady}
    />
  )
}
