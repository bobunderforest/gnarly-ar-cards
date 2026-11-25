declare module 'virtual:ar-cards/content' {
  type AssetKind = import('../config/content-layout.ts').AssetKind
  type UrlsByPath = Record<string, string>

  export const cardDocumentsByPath: Record<string, unknown>
  export const markerTargetsByPath: Record<string, unknown>
  export const luminanceUrlsByPath: UrlsByPath
  export const assetUrlsByPath: Record<AssetKind, UrlsByPath>
  export const storedAppSettings: unknown
}
