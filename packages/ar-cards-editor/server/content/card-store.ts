import {
  access,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { renameMarkerFiles } from './marker-processing.ts'
import { contentLayout } from '../../../config/content-layout.ts'
import {
  cardDir,
  cardDocumentPath,
  markerDataPath,
} from '../../../shared/card/content-paths.ts'
import {
  compareCardIds,
  createCardDocument,
  isValidCardId,
  parseCardDocument,
} from '../../../shared/card/document.ts'
import {
  markerInfoFromTarget,
  type MarkerTargetData,
} from '../../../shared/card/marker.ts'
import type {
  CardDetails,
  CardDocument,
  CardSummary,
  MarkerInfo,
} from '../../../shared/card/schema.ts'
import { badRequest, conflict, notFound } from '../http/http-error.ts'
import { absolutePath } from '../paths.ts'

const exists = (repoRelativePath: string) =>
  access(absolutePath(repoRelativePath)).then(
    () => true,
    () => false,
  )

const readJson = async (repoRelativePath: string): Promise<unknown> =>
  JSON.parse(await readFile(absolutePath(repoRelativePath), 'utf8'))

const writeJson = (repoRelativePath: string, value: unknown) =>
  writeFile(
    absolutePath(repoRelativePath),
    `${JSON.stringify(value, null, 2)}\n`,
  )

export const cardExists = (cardId: string) => exists(cardDocumentPath(cardId))

export const assertCardExists = async (cardId: string) => {
  if (!isValidCardId(cardId) || !(await cardExists(cardId)))
    throw notFound(`Card "${cardId}" not found`)
}

export const listCardIds = async () => {
  const entries = await readdir(absolutePath(contentLayout.cardsDir), {
    withFileTypes: true,
  }).catch(() => [])
  const folders = entries
    .filter((entry) => entry.isDirectory() && isValidCardId(entry.name))
    .map((entry) => entry.name)
  const withDocument = await Promise.all(folders.map(cardExists))
  return folders.filter((_, index) => withDocument[index]).sort(compareCardIds)
}

export const readCardDocument = async (cardId: string) => {
  await assertCardExists(cardId)
  return parseCardDocument(await readJson(cardDocumentPath(cardId)), cardId)
}

export const readMarkerInfo = async (
  cardId: string,
): Promise<MarkerInfo | null> => {
  const path = markerDataPath(cardId)
  if (!(await exists(path))) return null
  return markerInfoFromTarget(
    cardId,
    (await readJson(path)) as MarkerTargetData,
  )
}

export const readCardDetails = async (
  cardId: string,
): Promise<CardDetails> => ({
  document: await readCardDocument(cardId),
  marker: await readMarkerInfo(cardId),
})

const summaryOf = ({ document, marker }: CardDetails): CardSummary => ({
  id: document.id,
  title: document.title,
  objectCount: document.objects.length,
  marker,
})

export const listCardSummaries = async () =>
  Promise.all((await listCardIds()).map(readCardDetails)).then((cards) =>
    cards.map(summaryOf),
  )

export const createCard = async (cardId: string, title?: string) => {
  if (!isValidCardId(cardId))
    throw badRequest('Card id: lowercase letters, digits and dashes only')
  if (await exists(cardDir(cardId)))
    throw conflict(`Card "${cardId}" already exists`)
  await mkdir(absolutePath(cardDir(cardId)), { recursive: true })
  await writeJson(
    cardDocumentPath(cardId),
    createCardDocument(cardId, title?.trim() || cardId),
  )
  return readCardDetails(cardId)
}

export const saveCardDocument = async (cardId: string, value: unknown) => {
  await assertCardExists(cardId)
  let document: CardDocument
  try {
    document = parseCardDocument(value, cardId)
  } catch (error) {
    throw badRequest((error as Error).message)
  }
  await writeJson(cardDocumentPath(cardId), document)
  return readCardDetails(cardId)
}

export const renameCard = async (cardId: string, newId: string) => {
  await assertCardExists(cardId)
  if (newId === cardId) return readCardDetails(cardId)
  if (!isValidCardId(newId))
    throw badRequest('Card id: lowercase letters, digits and dashes only')
  if (await exists(cardDir(newId)))
    throw conflict(`Card "${newId}" already exists`)
  const document = await readCardDocument(cardId)
  await rename(absolutePath(cardDir(cardId)), absolutePath(cardDir(newId)))
  await writeJson(cardDocumentPath(newId), { ...document, id: newId })
  await renameMarkerFiles(newId, cardId)
  return readCardDetails(newId)
}

export const deleteCard = async (cardId: string) => {
  await assertCardExists(cardId)
  await rm(absolutePath(cardDir(cardId)), { recursive: true, force: true })
}
