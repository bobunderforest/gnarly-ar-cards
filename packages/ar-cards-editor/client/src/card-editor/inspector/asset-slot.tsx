import type { DragEvent } from 'react'
import type { AssetKind } from '@gnarlycode/ar-cards'
import {
  draggedAssetFile,
  isDraggingAsset,
} from '../../content-drawer/asset-drag'
import { useEditorState, useEditorStore } from '../state/editor-store'
import {
  cns,
  dropOutlineClass,
  Select,
  useDropTarget,
} from '@gnarlycode/editor-ui'

type Props = {
  kind: AssetKind
  value: string | null
  onChange: (file: string | null) => void
}

export function AssetSlot({ kind, value, onChange }: Props) {
  const store = useEditorStore()
  const assets = useEditorState((state) => state.assets[kind])
  const compatibleAssetDragged = useEditorState(
    (state) => state.draggedAssetKind === kind,
  )
  const dropTarget = useDropTarget({
    accepts: (event) => isDraggingAsset(event, kind),
    onDrop: (event: DragEvent) => {
      store.setDraggedAssetKind(null)
      const file = draggedAssetFile(event, kind)
      if (file) onChange(file)
    },
  })

  const isMissing =
    value !== null && !assets.some((asset) => asset.file === value)
  const options = assets.map((asset) => ({
    value: asset.file,
    label: asset.file,
  }))
  if (isMissing) options.unshift({ value, label: `${value} (missing)` })

  return (
    <span
      className={cns(
        'block rounded-md',
        dropOutlineClass({
          over: dropTarget.over,
          armed: compatibleAssetDragged,
        }),
        isMissing && '[&_select]:text-danger',
      )}
      {...dropTarget.handlers}
    >
      <Select
        value={value}
        options={options}
        noneLabel="None"
        onChange={onChange}
      />
    </span>
  )
}
