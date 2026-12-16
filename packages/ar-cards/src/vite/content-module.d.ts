declare module 'virtual:ar-cards/content' {
  type StoredContent = import('../card/stored-content.ts').StoredContent

  export const cardDocumentsByPath: StoredContent['cardDocumentsByPath']
  export const markerTargetsByPath: StoredContent['markerTargetsByPath']
  export const luminanceUrlsByPath: StoredContent['luminanceUrlsByPath']
  export const assetUrlsByPath: StoredContent['assetUrlsByPath']
  export const storedAppSettings: StoredContent['storedAppSettings']
}
