import {
  cardIdFromPath,
  compareCardIds,
  fileNameOf,
  luminanceFileOf,
  parseCardDocument,
  type CardDocument,
  type MarkerTargetData,
  type StoredContent,
} from '@gnarlycode/ar-cards'
import type { ImageTargetData } from '../xr8/types.ts'

export type TrackedCard = {
  document: CardDocument
  imageTarget: ImageTargetData
}

export type CardRegistry = {
  trackedCards: TrackedCard[]
  imageTargets: ImageTargetData[]
  findCard: (cardId: string) => CardDocument | null
}

const luminanceUrlKey = (cardId: string, file: string) => `${cardId}/${file}`

const luminanceUrlsByKey = (urlsByPath: Record<string, string>) =>
  new Map(
    Object.entries(urlsByPath).map(([path, url]) => [
      luminanceUrlKey(cardIdFromPath(path), fileNameOf(path)),
      url,
    ]),
  )

const markerTargetsByCardId = (targetsByPath: Record<string, unknown>) =>
  new Map(
    Object.entries(targetsByPath).map(([path, target]) => [
      cardIdFromPath(path),
      target as ImageTargetData,
    ]),
  )

const parseCards = (documentsByPath: Record<string, unknown>) =>
  Object.entries(documentsByPath)
    .map(([path, value]) => parseCardDocument(value, cardIdFromPath(path)))
    .sort((a, b) => compareCardIds(a.id, b.id))

export const createCardRegistry = (content: StoredContent): CardRegistry => {
  const luminanceUrls = luminanceUrlsByKey(content.luminanceUrlsByPath)
  const markerTargets = markerTargetsByCardId(content.markerTargetsByPath)
  const allCards = parseCards(content.cardDocumentsByPath)

  const imageTargetFor = (cardId: string): ImageTargetData | null => {
    const target = markerTargets.get(cardId)
    if (!target) return null
    const file = luminanceFileOf(target as unknown as MarkerTargetData)
    const url = luminanceUrls.get(luminanceUrlKey(cardId, file))
    if (!url) throw new Error(`[card-registry] ${cardId}: missing ${file}`)
    return { ...target, name: cardId, imagePath: url }
  }

  const trackedCards = allCards.flatMap((document) => {
    const imageTarget = imageTargetFor(document.id)
    return imageTarget ? [{ document, imageTarget }] : []
  })

  return {
    trackedCards,
    imageTargets: trackedCards.map((card) => card.imageTarget),
    findCard: (cardId) => allCards.find((card) => card.id === cardId) ?? null,
  }
}
