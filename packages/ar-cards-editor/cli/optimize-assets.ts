import { existsSync, readdirSync, statSync } from 'node:fs'
import {
  assetKinds,
  contentLayout,
  type AssetKind,
  assetPath,
  assetSourcePath,
  isAssetSourceFile,
  optimizedAssetFileFor,
} from '@gnarlycode/ar-cards'
import { optimizeAsset } from '../asset-pipeline/optimize-asset.ts'
import { projectConfig } from '../project/current-project.ts'
import { absolutePath } from '../project/paths.ts'

const isAssetKind = (value: string): value is AssetKind =>
  (assetKinds as string[]).includes(value)

const megabytes = (path: string) =>
  (statSync(path).size / 1024 / 1024).toFixed(2)

const sourceFilesOf = (kind: AssetKind) => {
  const sourceDir = absolutePath(contentLayout.assets[kind].sourceDir)
  if (!existsSync(sourceDir)) return []
  return readdirSync(sourceDir).filter((file) => isAssetSourceFile(kind, file))
}

const optimizeAssetsOfKind = async (kind: AssetKind) => {
  const sources = sourceFilesOf(kind)
  if (sources.length === 0)
    console.log(`No ${kind} files in ${contentLayout.assets[kind].sourceDir}`)
  for (const file of sources) {
    const input = absolutePath(assetSourcePath(kind, file))
    const output = absolutePath(
      assetPath(kind, optimizedAssetFileFor(kind, file)),
    )
    await optimizeAsset(kind, input, output, projectConfig.assetPipeline)
    console.log(`${file}: ${megabytes(input)} MB -> ${megabytes(output)} MB`)
  }
}

export const optimizeAssets = async (requestedKind: string | undefined) => {
  const kinds =
    requestedKind === undefined
      ? assetKinds
      : [requestedKind].filter(isAssetKind)
  if (kinds.length === 0) {
    console.error(
      `Unknown asset kind "${requestedKind}". Use: ${assetKinds.join(', ')}`,
    )
    process.exitCode = 1
    return
  }
  for (const kind of kinds) await optimizeAssetsOfKind(kind)
}
