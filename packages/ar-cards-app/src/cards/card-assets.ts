import {
  fileNameOf,
  type CardDocument,
  type StoredContent,
} from '@gnarlycode/ar-cards'
import type { CardAssetUrls } from '@gnarlycode/ar-cards/scene'

export type CardAssets = {
  urls: CardAssetUrls
  songUrlFor: (card: CardDocument) => string | null
}

const urlsByFileName = (urlsByPath: Record<string, string>) =>
  new Map(
    Object.entries(urlsByPath).map(([path, url]) => [fileNameOf(path), url]),
  )

export const createCardAssets = ({
  assetUrlsByPath,
}: StoredContent): CardAssets => {
  const modelUrls = urlsByFileName(assetUrlsByPath.model)
  const songUrls = urlsByFileName(assetUrlsByPath.song)
  return {
    urls: { modelUrl: (file) => modelUrls.get(file) ?? null },
    songUrlFor: (card) =>
      card.song ? (songUrls.get(card.song) ?? null) : null,
  }
}
