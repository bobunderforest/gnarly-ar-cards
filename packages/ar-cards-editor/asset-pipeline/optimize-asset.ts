import type { AssetKind } from '../config/content-layout.ts'
import { optimizeModel } from './model.ts'
import { encodeSong } from './song.ts'

type Optimizer = (inputPath: string, outputPath: string) => Promise<void>

const optimizerByKind: Record<AssetKind, Optimizer> = {
  model: optimizeModel,
  song: encodeSong,
}

export const optimizeAsset = (
  kind: AssetKind,
  inputPath: string,
  outputPath: string,
) => optimizerByKind[kind](inputPath, outputPath)
