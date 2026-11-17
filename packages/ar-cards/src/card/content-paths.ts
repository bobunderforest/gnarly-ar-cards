import { contentLayout, type AssetKind } from '../../config/content-layout.ts'

export const cardDir = (cardId: string) => `${contentLayout.cardsDir}/${cardId}`

export const cardDocumentPath = (cardId: string) =>
  `${cardDir(cardId)}/${contentLayout.cardDocumentFile}`

export const markerDir = (cardId: string) =>
  `${cardDir(cardId)}/${contentLayout.markerDir}`

export const markerDataPath = (cardId: string) =>
  `${markerDir(cardId)}/${cardId}.json`

export const markerFilePath = (cardId: string, file: string) =>
  `${markerDir(cardId)}/${file}`

export const assetPath = (kind: AssetKind, file: string) =>
  `${contentLayout.assets[kind].dir}/${file}`

const hasExtension = (file: string, extensions: readonly string[]) =>
  extensions.some((extension) => file.toLowerCase().endsWith(extension))

export const isAssetFile = (kind: AssetKind, file: string) =>
  hasExtension(file, contentLayout.assets[kind].extensions)

export const isAssetSourceFile = (kind: AssetKind, file: string) =>
  hasExtension(file, contentLayout.assets[kind].sourceExtensions)

export const assetKindForSourceFile = (file: string) =>
  (Object.keys(contentLayout.assets) as AssetKind[]).find((kind) =>
    isAssetSourceFile(kind, file),
  ) ?? null

export const assetSourcePath = (kind: AssetKind, file: string) =>
  `${contentLayout.assets[kind].sourceDir}/${file}`

export const baseNameOf = (file: string) => file.replace(/\.[^.]+$/, '')

export const optimizedAssetFileFor = (kind: AssetKind, sourceFile: string) =>
  `${baseNameOf(sourceFile)}${contentLayout.assets[kind].extensions[0]}`

export const acceptedUploadTypes = (kind: AssetKind) =>
  contentLayout.assets[kind].sourceExtensions.join(',')

export const fileNameOf = (path: string) => path.split('/').pop()!

const CARD_ID_IN_PATH = new RegExp(
  `(?:^|/)${fileNameOf(contentLayout.cardsDir)}/([^/]+)/`,
)

export const cardIdFromPath = (path: string) => {
  const id = path.match(CARD_ID_IN_PATH)?.[1]
  if (!id) throw new Error(`No card id in path: ${path}`)
  return id
}

export const contentUrl = (repoRelativePath: string) =>
  `/${encodeURI(repoRelativePath)}`
