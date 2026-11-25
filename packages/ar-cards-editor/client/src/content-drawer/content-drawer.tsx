import { useEffect, useRef, useState } from 'react'
import {
  assetKinds,
  type AssetKind,
  acceptedUploadTypes,
  assetKindForSourceFile,
  optimizedAssetFileFor,
} from '@gnarlycode/ar-cards'
import type { AssetInfo, AssetLibrary } from '../../../api/contract'
import { assetUrl, editorApi } from '../app/api-client'
import {
  cns,
  FileButton,
  IconButton,
  isDraggingFiles,
  SegmentedControl,
  Tile,
  TileGrid,
  useDropTarget,
} from '@gnarlycode/editor-ui'
import { startAssetDrag } from './asset-drag'

const kindLabels: Record<
  AssetKind,
  { title: string; icon: string; iconClass: string }
> = {
  model: { title: 'Models', icon: '◆', iconClass: 'text-asset-model' },
  song: { title: 'Songs', icon: '♪', iconClass: 'text-asset-song' },
}

const BYTES_PER_KB = 1024

const formatSize = (bytes: number) => {
  const kilobytes = bytes / BYTES_PER_KB
  return kilobytes < BYTES_PER_KB
    ? `${Math.max(1, Math.round(kilobytes))} KB`
    : `${(kilobytes / BYTES_PER_KB).toFixed(1)} MB`
}

const usageCountText = (asset: AssetInfo) =>
  `${asset.usedByCardIds.length} ${asset.usedByCardIds.length === 1 ? 'card' : 'cards'}`

const usageText = (asset: AssetInfo) =>
  asset.usedByCardIds.length
    ? `Used by ${asset.usedByCardIds.join(', ')}`
    : 'Not used by any card'

type Props = {
  assets: AssetLibrary
  onAssetsChange: (assets: AssetLibrary) => void
  onAssetDragChange?: (kind: AssetKind | null) => void
  onClose?: () => void
  className?: string
}

export function ContentDrawer({
  assets,
  onAssetsChange,
  onAssetDragChange,
  onClose,
  className,
}: Props) {
  const [activeKind, setActiveKind] = useState<AssetKind>('model')
  const [filter, setFilter] = useState('')
  const [busyMessage, setBusyMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const preview = useSongPreview()

  const existingFiles = (kind: AssetKind) =>
    new Set(assets[kind].map((asset) => asset.file))

  const confirmReplacements = (files: File[]) =>
    files.filter((file) => {
      const kind = assetKindForSourceFile(file.name)
      if (!kind) return true
      const target = optimizedAssetFileFor(kind, file.name)
      return (
        !existingFiles(kind).has(target) ||
        confirm(`Replace ${target}? Cards using it will show the new version.`)
      )
    })

  const importFiles = async (files: File[]) => {
    setError(null)
    for (const file of confirmReplacements(files)) {
      const kind = assetKindForSourceFile(file.name)
      if (!kind) {
        setError(`${file.name}: unsupported file type`)
        continue
      }
      setBusyMessage(`Importing ${file.name}…`)
      try {
        onAssetsChange(await editorApi.uploadAsset(kind, file))
        setActiveKind(kind)
      } catch (reason) {
        setError((reason as Error).message)
      }
    }
    setBusyMessage(null)
  }

  const removeAsset = async (kind: AssetKind, asset: AssetInfo) => {
    if (!confirm(`Delete ${asset.file}? Its source file is deleted too.`))
      return
    setError(null)
    try {
      if (preview.playingFile === asset.file) preview.stop()
      onAssetsChange(await editorApi.deleteAsset(kind, asset.file))
    } catch (reason) {
      setError((reason as Error).message)
    }
  }

  const fileDrop = useDropTarget({
    accepts: isDraggingFiles,
    onDrop: (event) => importFiles([...event.dataTransfer.files]),
  })

  const visibleAssets = assets[activeKind].filter((asset) =>
    asset.file.toLowerCase().includes(filter.trim().toLowerCase()),
  )

  const emptyText = filter
    ? 'No match.'
    : `No ${kindLabels[activeKind].title.toLowerCase()} yet. Import or drop files here.`

  return (
    <section
      className={cns(
        `
          flex min-h-200 flex-col overflow-hidden rounded-lg border border-edge
          bg-panel
        `,
        fileDrop.over &&
          'outline-2 -outline-offset-4 outline-accent outline-dashed',
        className,
      )}
      {...fileDrop.handlers}
    >
      <header className="flex items-center gap-8 border-b border-edge px-8 py-6">
        <SegmentedControl
          options={assetKinds.map((kind) => ({
            value: kind,
            label: `${kindLabels[kind].title} (${assets[kind].length})`,
          }))}
          value={activeKind}
          onChange={setActiveKind}
        />
        <input
          className="w-180"
          placeholder="Search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <FileButton
          multiple
          accept={acceptedUploadTypes(activeKind)}
          disabled={busyMessage !== null}
          onFiles={importFiles}
        >
          Import…
        </FileButton>
        <span className="flex-1" />
        {busyMessage && <span className="text-muted">{busyMessage}</span>}
        {error && (
          <span className="max-w-[40%] truncate text-danger">{error}</span>
        )}
        {onClose && (
          <IconButton title="Close (Ctrl+Space)" onClick={onClose}>
            ×
          </IconButton>
        )}
      </header>
      <TileGrid empty={visibleAssets.length ? null : emptyText}>
        {visibleAssets.map((asset) => (
          <Tile
            key={asset.file}
            icon={kindLabels[activeKind].icon}
            iconClassName={kindLabels[activeKind].iconClass}
            name={asset.file}
            caption={`${formatSize(asset.sizeBytes)} · ${usageCountText(asset)}`}
            draggable
            title={`${asset.file}\n${usageText(asset)}\nDrag onto a matching field`}
            onDragStart={(event) => {
              startAssetDrag(event, activeKind, asset.file)
              onAssetDragChange?.(activeKind)
            }}
            onDragEnd={() => onAssetDragChange?.(null)}
            actions={
              <>
                {activeKind === 'song' && (
                  <IconButton
                    title="Preview"
                    onClick={() => preview.toggle(asset.file)}
                  >
                    {preview.playingFile === asset.file ? '■' : '▶'}
                  </IconButton>
                )}
                <IconButton
                  className="text-danger"
                  title={
                    asset.usedByCardIds.length
                      ? `${usageText(asset)}. Unassign it first.`
                      : 'Delete'
                  }
                  disabled={asset.usedByCardIds.length > 0}
                  onClick={() => removeAsset(activeKind, asset)}
                >
                  🗑
                </IconButton>
              </>
            }
          />
        ))}
      </TileGrid>
    </section>
  )
}

const useSongPreview = () => {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playingFile, setPlayingFile] = useState<string | null>(null)

  const stop = () => {
    audio.current?.pause()
    audio.current = null
    setPlayingFile(null)
  }

  const toggle = (file: string) => {
    const wasPlaying = playingFile === file
    stop()
    if (wasPlaying) return
    const player = new Audio(assetUrl('song', file))
    player.addEventListener('ended', stop)
    player.play().catch(stop)
    audio.current = player
    setPlayingFile(file)
  }

  useEffect(() => () => audio.current?.pause(), [])

  return { playingFile, toggle, stop }
}
