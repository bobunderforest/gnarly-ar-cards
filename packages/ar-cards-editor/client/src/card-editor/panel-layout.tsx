import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'

export type ResizablePanel = 'hierarchy' | 'inspector' | 'drawer'

type PanelSizes = Record<ResizablePanel, number>

const STORAGE_KEY = 'sean-cards-editor:panel-sizes'

const defaultSizes: PanelSizes = { hierarchy: 220, inspector: 340, drawer: 240 }

const sizeLimits: Record<ResizablePanel, { min: number; max: number }> = {
  hierarchy: { min: 140, max: 520 },
  inspector: { min: 260, max: 640 },
  drawer: { min: 120, max: 640 },
}

const growDirection: Record<ResizablePanel, { axis: 'x' | 'y'; sign: 1 | -1 }> =
  {
    hierarchy: { axis: 'x', sign: 1 },
    inspector: { axis: 'x', sign: -1 },
    drawer: { axis: 'y', sign: -1 },
  }

const clampSize = (panel: ResizablePanel, size: number) =>
  Math.round(
    Math.min(sizeLimits[panel].max, Math.max(sizeLimits[panel].min, size)),
  )

const readStoredSizes = (): PanelSizes => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return { ...defaultSizes, ...stored }
  } catch {
    return defaultSizes
  }
}

const storeSizes = (sizes: PanelSizes) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sizes))
  } catch {
    return
  }
}

export const usePanelSizes = () => {
  const [sizes, setSizes] = useState(readStoredSizes)

  const resize = (panel: ResizablePanel, size: number) =>
    setSizes((current) => ({ ...current, [panel]: clampSize(panel, size) }))

  const latestSizes = useRef(sizes)
  latestSizes.current = sizes
  const persist = () => storeSizes(latestSizes.current)

  const layoutStyle = {
    '--hierarchy-width': `${sizes.hierarchy}px`,
    '--inspector-width': `${sizes.inspector}px`,
    '--drawer-height': `${sizes.drawer}px`,
  } as CSSProperties

  return { sizes, resize, persist, layoutStyle }
}

type DragStart = { pointerId: number; position: number; size: number }

type SplitterProps = {
  panel: ResizablePanel
  size: number
  onResize: (panel: ResizablePanel, size: number) => void
  onResizeEnd: () => void
}

export function PanelSplitter({
  panel,
  size,
  onResize,
  onResizeEnd,
}: SplitterProps) {
  const dragStart = useRef<DragStart | null>(null)
  const { axis, sign } = growDirection[panel]
  const pointerPosition = (event: PointerEvent) =>
    axis === 'x' ? event.clientX : event.clientY

  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = {
      pointerId: event.pointerId,
      position: pointerPosition(event),
      size,
    }
  }

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current
    if (!start || start.pointerId !== event.pointerId) return
    const moved = pointerPosition(event) - start.position
    onResize(panel, start.size + moved * sign)
  }

  const endResize = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current?.pointerId !== event.pointerId) return
    dragStart.current = null
    onResizeEnd()
  }

  return (
    <div
      className={`panel-splitter splitter-${panel}`}
      role="separator"
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      onPointerDown={startResize}
      onPointerMove={followPointer}
      onPointerUp={endResize}
      onPointerCancel={endResize}
      onDoubleClick={() => {
        onResize(panel, defaultSizes[panel])
        onResizeEnd()
      }}
    />
  )
}
