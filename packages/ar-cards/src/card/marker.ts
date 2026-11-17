import { contentUrl, fileNameOf, markerFilePath } from './content-paths.ts'
import type { MarkerInfo } from './schema.ts'

export type MarkerTargetData = {
  name: string
  imagePath: string
  properties: { width: number; height: number; isRotated?: boolean }
  resources?: {
    originalImage?: string
    croppedImage?: string
    thumbnailImage?: string
    luminanceImage?: string
    uprightImage?: string
    uprightThumbnail?: string
  }
  updated: number
}

type MarkerResourceKey = keyof NonNullable<MarkerTargetData['resources']>

export const uprightResourceKeys: [MarkerResourceKey, MarkerResourceKey][] = [
  ['croppedImage', 'uprightImage'],
  ['thumbnailImage', 'uprightThumbnail'],
]

const uprightWidthOverHeight = ({ properties }: MarkerTargetData) =>
  properties.isRotated
    ? properties.height / properties.width
    : properties.width / properties.height

export const luminanceFileOf = (target: MarkerTargetData) =>
  target.resources?.luminanceImage ?? fileNameOf(target.imagePath)

export const markerInfoFromTarget = (
  cardId: string,
  target: MarkerTargetData,
): MarkerInfo => {
  const resources = target.resources ?? {}
  const croppedFile =
    resources.uprightImage ?? resources.croppedImage ?? luminanceFileOf(target)
  const thumbnailFile =
    resources.uprightThumbnail ?? resources.thumbnailImage ?? croppedFile
  const cacheBust = `?v=${target.updated}`
  return {
    imageUrl: contentUrl(markerFilePath(cardId, croppedFile)) + cacheBust,
    thumbnailUrl: contentUrl(markerFilePath(cardId, thumbnailFile)) + cacheBust,
    widthOverHeight: uprightWidthOverHeight(target),
    updated: target.updated,
  }
}
