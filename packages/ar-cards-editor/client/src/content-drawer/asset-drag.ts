import type { DragEvent } from 'react'
import type { AssetKind } from '../../../../config/content-layout'

const assetMimeType = (kind: AssetKind) => `application/x-card-asset-${kind}`

export const startAssetDrag = (
  event: DragEvent,
  kind: AssetKind,
  file: string,
) => {
  event.dataTransfer.setData(assetMimeType(kind), file)
  event.dataTransfer.setData('text/plain', file)
  event.dataTransfer.effectAllowed = 'copy'
}

export const isDraggingAsset = (
  event: { dataTransfer: DataTransfer | null },
  kind: AssetKind,
) => event.dataTransfer?.types.includes(assetMimeType(kind)) ?? false

export const draggedAssetFile = (
  event: { dataTransfer: DataTransfer | null },
  kind: AssetKind,
) => event.dataTransfer?.getData(assetMimeType(kind)) || null

export const isDraggingOsFiles = (event: DragEvent) =>
  event.dataTransfer.types.includes('Files')
