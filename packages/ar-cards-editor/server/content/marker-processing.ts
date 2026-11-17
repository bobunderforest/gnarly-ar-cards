import { readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { applyCrop } from '@8thwall/image-target-cli/src/apply.js'
import {
  getDefaultCrop,
  validateCrop,
} from '@8thwall/image-target-cli/src/crop.js'
import {
  markerDataPath,
  markerDir,
} from '../../../shared/card/content-paths.ts'
import {
  uprightResourceKeys,
  type MarkerTargetData,
} from '../../../shared/card/marker.ts'
import { badRequest } from '../http/http-error.ts'
import { absolutePath } from '../paths.ts'

const uprightImage = async (upload: Buffer) => {
  try {
    return sharp(await sharp(upload).rotate().toBuffer())
  } catch {
    throw badRequest('Upload is not a readable image')
  }
}

export const processMarkerImage = async (cardId: string, upload: Buffer) => {
  const image = await uprightImage(upload)
  const { width, height } = await image.metadata()
  const size = { width, height }
  const isLandscape = width > height
  const crop = getDefaultCrop(size, isLandscape)
  const processedSize = isLandscape ? { width: height, height: width } : size
  const problems = validateCrop(crop, processedSize)
  if (problems.length) throw badRequest(problems.join('. '))

  const folder = absolutePath(markerDir(cardId))
  await rm(folder, { recursive: true, force: true })
  await applyCrop(
    image,
    { type: 'PLANAR', geometry: crop },
    folder,
    cardId,
    true,
  )
  if (isLandscape) await writeUprightImages(cardId)
}

const QUARTER_TURN_BACK = -90

const uprightFileOf = (rotatedFile: string) =>
  rotatedFile.replace('_', '_upright_')

const readTarget = async (cardId: string) =>
  JSON.parse(
    await readFile(absolutePath(markerDataPath(cardId)), 'utf8'),
  ) as MarkerTargetData

const writeTarget = (cardId: string, target: MarkerTargetData) =>
  writeFile(
    absolutePath(markerDataPath(cardId)),
    `${JSON.stringify(target, null, 2)}
`,
  )

const writeUprightImages = async (cardId: string) => {
  const target = await readTarget(cardId)
  const folder = absolutePath(markerDir(cardId))
  const resources = { ...target.resources }
  for (const [rotatedKey, uprightKey] of uprightResourceKeys) {
    const rotatedFile = resources[rotatedKey]
    if (!rotatedFile) continue
    const uprightFile = uprightFileOf(rotatedFile)
    await sharp(join(folder, rotatedFile))
      .rotate(QUARTER_TURN_BACK)
      .toFile(join(folder, uprightFile))
    resources[uprightKey] = uprightFile
  }
  await writeTarget(cardId, { ...target, resources })
  await turnOriginalUpright(folder, target)
}

const turnOriginalUpright = async (
  folder: string,
  target: MarkerTargetData,
) => {
  const originalFile = target.resources?.originalImage
  if (!originalFile) return
  const originalPath = join(folder, originalFile)
  const upright = await sharp(originalPath).rotate(QUARTER_TURN_BACK).toBuffer()
  await writeFile(originalPath, upright)
}

const withNewPrefix = (file: string, oldId: string, newId: string) =>
  file.startsWith(`${oldId}.`) || file.startsWith(`${oldId}_`)
    ? newId + file.slice(oldId.length)
    : file

export const renameMarkerFiles = async (cardId: string, previousId: string) => {
  const folder = absolutePath(markerDir(cardId))
  const files = await readdir(folder).catch(() => null)
  if (!files) return
  for (const file of files) {
    const renamed = withNewPrefix(file, previousId, cardId)
    if (renamed !== file)
      await rename(join(folder, file), join(folder, renamed))
  }

  const target = await readTarget(cardId)
  const renamedResources = Object.fromEntries(
    Object.entries(target.resources ?? {}).map(([key, file]) => [
      key,
      file && withNewPrefix(file, previousId, cardId),
    ]),
  )
  const imageFolder = target.imagePath.split('/').slice(0, -1)
  const imageFile = target.imagePath.split('/').pop()!
  const updated: MarkerTargetData = {
    ...target,
    name: cardId,
    imagePath: [
      ...imageFolder,
      withNewPrefix(imageFile, previousId, cardId),
    ].join('/'),
    resources: renamedResources,
    updated: Date.now(),
  }
  await writeTarget(cardId, updated)
}
