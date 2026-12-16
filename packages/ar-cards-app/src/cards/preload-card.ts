import { useGLTF } from '@react-three/drei'
import { modelFilesOf } from '@gnarlycode/ar-cards'
import { preloadParam } from '../url-params.ts'
import type { CardAssets } from './card-assets.ts'
import type { CardRegistry } from './card-registry.ts'

const cardIdFromPreloadParam = () => {
  if (!preloadParam) return null
  const isBareCardNumber = /^\d+$/.test(preloadParam)
  return isBareCardNumber ? `card-${preloadParam}` : preloadParam
}

export const preloadCardFromQuery = (
  registry: CardRegistry,
  assets: CardAssets,
) => {
  const cardId = cardIdFromPreloadParam()
  const card = cardId ? registry.findCard(cardId) : null
  if (!card) return
  for (const file of modelFilesOf(card)) {
    const url = assets.urls.modelUrl(file)
    if (url) useGLTF.preload(url)
  }
}
