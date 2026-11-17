import { readdirSync, statSync } from 'node:fs'
import {
  assetKinds,
  contentLayout,
  type AssetKind,
} from '../config/content-layout.ts'
import {
  assetPath,
  assetSourcePath,
  isAssetSourceFile,
  optimizedAssetFileFor,
} from '../shared/card/content-paths.ts'
import { optimizeAsset } from '../asset-pipeline/optimize-asset.ts'

const requestedKind = process.argv[2] as AssetKind | undefined

if (requestedKind && !assetKinds.includes(requestedKind)) {
  console.error(
    `Unknown asset kind "${requestedKind}". Use: ${assetKinds.join(', ')}`,
  )
  process.exit(1)
}

const megabytes = (path: string) =>
  (statSync(path).size / 1024 / 1024).toFixed(2)

for (const kind of requestedKind ? [requestedKind] : assetKinds) {
  const sources = readdirSync(contentLayout.assets[kind].sourceDir).filter(
    (file) => isAssetSourceFile(kind, file),
  )
  for (const file of sources) {
    const input = assetSourcePath(kind, file)
    const output = assetPath(kind, optimizedAssetFileFor(kind, file))
    await optimizeAsset(kind, input, output)
    console.log(`${file}: ${megabytes(input)} MB -> ${megabytes(output)} MB`)
  }
}
