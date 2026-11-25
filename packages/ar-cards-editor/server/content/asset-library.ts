import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  assetKinds,
  contentLayout,
  type AssetKind,
  assetPath,
  assetSourcePath,
  baseNameOf,
  isAssetFile,
  isAssetSourceFile,
  optimizedAssetFileFor,
  referencedAssets,
} from '@gnarlycode/ar-cards'
import { optimizeAsset } from '../../asset-pipeline/optimize-asset.ts'
import type { AssetInfo, AssetLibrary } from '../../api/contract.ts'
import { badRequest, conflict, notFound } from '../http/http-error.ts'
import { absolutePath } from '../../project/paths.ts'
import { projectConfig } from '../../project/current-project.ts'
import { listCardIds, readCardDocument } from './card-store.ts'

const UNSAFE_FILE_NAME_CHARACTERS = /[^\w\-. ()]/g

const usageKey = (kind: AssetKind, file: string) => `${kind}/${file}`

const isAssetKind = (kind: string): kind is AssetKind =>
  (assetKinds as string[]).includes(kind)

export const parseAssetKind = (kind: string) => {
  if (!isAssetKind(kind)) throw notFound(`Unknown asset kind "${kind}"`)
  return kind
}

const filesIn = async (projectRelativeDir: string) => {
  const entries = await readdir(absolutePath(projectRelativeDir), {
    withFileTypes: true,
  }).catch(() => [])
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name)
}

const cardIdsByAsset = async () => {
  const usage = new Map<string, string[]>()
  for (const cardId of await listCardIds()) {
    const card = await readCardDocument(cardId)
    for (const { kind, file } of referencedAssets(card)) {
      const key = usageKey(kind, file)
      const users = usage.get(key) ?? []
      if (!users.includes(cardId)) users.push(cardId)
      usage.set(key, users)
    }
  }
  return usage
}

const listAssetsOfKind = async (
  kind: AssetKind,
  usage: Map<string, string[]>,
): Promise<AssetInfo[]> => {
  const files = (await filesIn(contentLayout.assets[kind].dir))
    .filter((file) => isAssetFile(kind, file))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  return Promise.all(
    files.map(async (file) => ({
      file,
      sizeBytes: (await stat(absolutePath(assetPath(kind, file)))).size,
      usedByCardIds: usage.get(usageKey(kind, file)) ?? [],
    })),
  )
}

export const listAssetLibrary = async (): Promise<AssetLibrary> => {
  const usage = await cardIdsByAsset()
  const lists = await Promise.all(
    assetKinds.map((kind) => listAssetsOfKind(kind, usage)),
  )
  return Object.fromEntries(
    assetKinds.map((kind, index) => [kind, lists[index]]),
  ) as AssetLibrary
}

const safeUploadName = (kind: AssetKind, requestedName: string) => {
  const name = (requestedName.split(/[\\/]/).pop() ?? '')
    .replace(UNSAFE_FILE_NAME_CHARACTERS, '_')
    .trim()
  if (!name || name.startsWith('.') || !baseNameOf(name))
    throw badRequest('Missing file name')
  if (!isAssetSourceFile(kind, name))
    throw badRequest(
      `${kind} must be one of: ${contentLayout.assets[kind].sourceExtensions.join(', ')}`,
    )
  return name
}

const sourceFilesWithBaseName = async (kind: AssetKind, baseName: string) =>
  (await filesIn(contentLayout.assets[kind].sourceDir)).filter(
    (file) => isAssetSourceFile(kind, file) && baseNameOf(file) === baseName,
  )

const removeSources = async (kind: AssetKind, baseName: string) => {
  for (const file of await sourceFilesWithBaseName(kind, baseName))
    await rm(absolutePath(assetSourcePath(kind, file)), { force: true })
}

const optimizeInScratchDir = async (
  kind: AssetKind,
  sourceName: string,
  upload: Buffer,
) => {
  const scratchDir = await mkdtemp(join(tmpdir(), 'card-asset-'))
  const scratchSource = join(scratchDir, sourceName)
  const scratchOutput = join(
    scratchDir,
    `optimized-${optimizedAssetFileFor(kind, sourceName)}`,
  )
  await writeFile(scratchSource, upload)
  try {
    await optimizeAsset(
      kind,
      scratchSource,
      scratchOutput,
      projectConfig.assetPipeline,
    )
  } catch (error) {
    await rm(scratchDir, { recursive: true, force: true })
    throw badRequest(
      `Could not import ${sourceName}: ${(error as Error).message}`,
    )
  }
  return { scratchDir, scratchSource, scratchOutput }
}

export const importAsset = async (
  kind: AssetKind,
  requestedName: string,
  upload: Buffer,
) => {
  const sourceName = safeUploadName(kind, requestedName)
  const { scratchDir, scratchSource, scratchOutput } =
    await optimizeInScratchDir(kind, sourceName, upload)

  const { dir, sourceDir } = contentLayout.assets[kind]
  await mkdir(absolutePath(dir), { recursive: true })
  await mkdir(absolutePath(sourceDir), { recursive: true })
  await removeSources(kind, baseNameOf(sourceName))
  await copyFile(scratchSource, absolutePath(assetSourcePath(kind, sourceName)))
  await copyFile(
    scratchOutput,
    absolutePath(assetPath(kind, optimizedAssetFileFor(kind, sourceName))),
  )
  await rm(scratchDir, { recursive: true, force: true })
  return listAssetLibrary()
}

export const deleteAsset = async (kind: AssetKind, file: string) => {
  const exists = (await filesIn(contentLayout.assets[kind].dir)).includes(file)
  if (!isAssetFile(kind, file) || !exists)
    throw notFound(`No ${kind} named "${file}"`)
  const usedBy = (await cardIdsByAsset()).get(usageKey(kind, file)) ?? []
  if (usedBy.length)
    throw conflict(
      `${file} is used by ${usedBy.join(', ')}. Unassign it first.`,
    )
  await rm(absolutePath(assetPath(kind, file)), { force: true })
  await removeSources(kind, baseNameOf(file))
  return listAssetLibrary()
}
