import type { AssetKind } from '../config/content-layout.ts'

type UrlsByPath = Record<string, string>

export type StoredContent = {
  cardDocumentsByPath: Record<string, unknown>
  markerTargetsByPath: Record<string, unknown>
  luminanceUrlsByPath: UrlsByPath
  assetUrlsByPath: Record<AssetKind, UrlsByPath>
  storedAppSettings: unknown
}
