import { useState, type DragEvent } from 'react'
import type { AssetKind } from '../../../../config/content-layout'
import { draggedAssetFile, isDraggingAsset } from '../content-drawer/asset-drag'
import { useEditorState, useEditorStore } from './editor-store'
import { Select } from './field-inputs'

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
  const [pointerOver, setPointerOver] = useState(false)

  const allowDrop = (event: DragEvent) => {
    if (!isDraggingAsset(event, kind)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setPointerOver(true)
  }

  const assignDropped = (event: DragEvent) => {
    const file = draggedAssetFile(event, kind)
    setPointerOver(false)
    store.setDraggedAssetKind(null)
    if (!file) return
    event.preventDefault()
    onChange(file)
  }

  const isMissing =
    value !== null && !assets.some((asset) => asset.file === value)
  const options = assets.map((asset) => ({
    value: asset.file,
    label: asset.file,
  }))
  if (isMissing) options.unshift({ value, label: `${value} (missing)` })

  const dropState = pointerOver
    ? 'drop-hover'
    : compatibleAssetDragged
      ? 'drop-ready'
      : ''

  return (
    <span
      className={`asset-slot ${dropState} ${isMissing ? 'missing' : ''}`}
      onDragEnter={allowDrop}
      onDragOver={allowDrop}
      onDragLeave={() => setPointerOver(false)}
      onDrop={assignDropped}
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
