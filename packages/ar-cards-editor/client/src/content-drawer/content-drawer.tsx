import { useEffect, useRef, useState, type DragEvent } from 'react'
import { assetKinds, type AssetKind } from '../../../../config/content-layout'
import type { AssetInfo, AssetLibrary } from '../../../../shared/api/contract'
import {
  acceptedUploadTypes,
  assetKindForSourceFile,
  optimizedAssetFileFor,
} from '../../../../shared/card/content-paths'
import { assetUrl, editorApi } from '../api-client'
import { isDraggingOsFiles, startAssetDrag } from './asset-drag'

const kindLabels: Record<AssetKind, { title: string; icon: string }> = {
  model: { title: 'Models', icon: '◆' },
  song: { title: 'Songs', icon: '♪' },
}

const BYTES_PER_KB = 1024

const formatSize = (bytes: number) => {
  const kilobytes = bytes / BYTES_PER_KB
  return kilobytes < BYTES_PER_KB
    ? `${Math.max(1, Math.round(kilobytes))} KB`
    : `${(kilobytes / BYTES_PER_KB).toFixed(1)} MB`
}

const usageText = (asset: AssetInfo) =>
  asset.usedByCardIds.length
    ? `Used by ${asset.usedByCardIds.join(', ')}`
    : 'Not used by any card'

type Props = {
  assets: AssetLibrary
  onAssetsChange: (assets: AssetLibrary) => void
  onAssetDragChange?: (kind: AssetKind | null) => void
  onClose?: () => void
}

export function ContentDrawer({
  assets,
  onAssetsChange,
  onAssetDragChange,
  onClose,
}: Props) {
  const [activeKind, setActiveKind] = useState<AssetKind>('model')
  const [filter, setFilter] = useState('')
  const [busyMessage, setBusyMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [receivingFiles, setReceivingFiles] = useState(false)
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

  const acceptOsFiles = (event: DragEvent) => {
    if (!isDraggingOsFiles(event)) return
    event.preventDefault()
    setReceivingFiles(true)
  }

  const importDroppedFiles = (event: DragEvent) => {
    if (!isDraggingOsFiles(event)) return
    event.preventDefault()
    setReceivingFiles(false)
    importFiles([...event.dataTransfer.files])
  }

  const visibleAssets = assets[activeKind].filter((asset) =>
    asset.file.toLowerCase().includes(filter.trim().toLowerCase()),
  )

  return (
    <section
      className={`content-drawer ${receivingFiles ? 'receiving-files' : ''}`}
      onDragOver={acceptOsFiles}
      onDragLeave={() => setReceivingFiles(false)}
      onDrop={importDroppedFiles}
    >
      <header className="drawer-header">
        <div className="segmented">
          {assetKinds.map((kind) => (
            <button
              key={kind}
              className={kind === activeKind ? 'active' : ''}
              onClick={() => setActiveKind(kind)}
            >
              {kindLabels[kind].title} ({assets[kind].length})
            </button>
          ))}
        </div>
        <input
          className="drawer-search"
          placeholder="Search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <ImportButton
          kind={activeKind}
          disabled={busyMessage !== null}
          onFiles={importFiles}
        />
        <span className="toolbar-spacer" />
        {busyMessage && <span className="muted">{busyMessage}</span>}
        {error && <span className="error-text drawer-error">{error}</span>}
        {onClose && (
          <button
            className="icon-button"
            title="Close (Ctrl+Space)"
            onClick={onClose}
          >
            ×
          </button>
        )}
      </header>
      <ul className="asset-grid">
        {visibleAssets.map((asset) => (
          <li
            key={asset.file}
            className="asset-tile"
            draggable
            title={`${asset.file}\n${usageText(asset)}\nDrag onto a matching field`}
            onDragStart={(event) => {
              startAssetDrag(event, activeKind, asset.file)
              onAssetDragChange?.(activeKind)
            }}
            onDragEnd={() => onAssetDragChange?.(null)}
          >
            <span className={`asset-icon asset-icon-${activeKind}`}>
              {kindLabels[activeKind].icon}
            </span>
            <span className="asset-name">{asset.file}</span>
            <span className="asset-meta muted">
              {formatSize(asset.sizeBytes)} · {asset.usedByCardIds.length}{' '}
              {asset.usedByCardIds.length === 1 ? 'card' : 'cards'}
            </span>
            <span className="asset-actions">
              {activeKind === 'song' && (
                <button
                  className="icon-button"
                  title="Preview"
                  onClick={() => preview.toggle(asset.file)}
                >
                  {preview.playingFile === asset.file ? '■' : '▶'}
                </button>
              )}
              <button
                className="icon-button danger"
                title={
                  asset.usedByCardIds.length
                    ? `${usageText(asset)}. Unassign it first.`
                    : 'Delete'
                }
                disabled={asset.usedByCardIds.length > 0}
                onClick={() => removeAsset(activeKind, asset)}
              >
                🗑
              </button>
            </span>
          </li>
        ))}
        {!visibleAssets.length && (
          <li className="muted asset-empty">
            {filter
              ? 'No match.'
              : `No ${kindLabels[activeKind].title.toLowerCase()} yet. Import or drop files here.`}
          </li>
        )}
      </ul>
    </section>
  )
}

function ImportButton({
  kind,
  disabled,
  onFiles,
}: {
  kind: AssetKind
  disabled: boolean
  onFiles: (files: File[]) => void
}) {
  return (
    <label className={`button ${disabled ? 'disabled' : ''}`}>
      Import…
      <input
        type="file"
        hidden
        multiple
        disabled={disabled}
        accept={acceptedUploadTypes(kind)}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          onFiles(files)
        }}
      />
    </label>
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
