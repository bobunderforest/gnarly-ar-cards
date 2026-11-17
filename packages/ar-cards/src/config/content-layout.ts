export const contentLayout = {
  root: 'content',
  cardsDir: 'content/cards',
  appSettingsFile: 'content/app-settings.json',
  cardDocumentFile: 'card.json',
  markerDir: 'marker',
  assets: {
    model: {
      dir: 'content/models',
      sourceDir: 'content/models/source',
      extensions: ['.glb'],
      sourceExtensions: ['.glb'],
    },
    song: {
      dir: 'content/songs',
      sourceDir: 'content/songs/source',
      extensions: ['.m4a'],
      sourceExtensions: [
        '.wav',
        '.aiff',
        '.aif',
        '.flac',
        '.mp3',
        '.m4a',
        '.ogg',
      ],
    },
  },
} as const

export type AssetKind = keyof typeof contentLayout.assets

export const assetKinds = Object.keys(contentLayout.assets) as AssetKind[]
