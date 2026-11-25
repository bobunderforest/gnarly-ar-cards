import { createDragChannel } from '@gnarlycode/editor-ui'
import type { AssetKind } from '@gnarlycode/ar-cards'

const assetChannel = (kind: AssetKind) =>
  createDragChannel(`application/x-card-asset-${kind}`)

type DragSource = { dataTransfer: DataTransfer }
type DragProbe = { dataTransfer: DataTransfer | null }

export const startAssetDrag = (
  event: DragSource,
  kind: AssetKind,
  file: string,
) => assetChannel(kind).start(event, file)

export const isDraggingAsset = (event: DragProbe, kind: AssetKind) =>
  assetChannel(kind).isDragging(event)

export const draggedAssetFile = (event: DragProbe, kind: AssetKind) =>
  assetChannel(kind).read(event)
