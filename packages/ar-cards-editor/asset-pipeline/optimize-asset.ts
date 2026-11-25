import type { AssetKind } from '@gnarlycode/ar-cards'
import type { AssetPipelineSettings } from '../config/asset-pipeline.ts'
import { optimizeModel } from './model.ts'
import { encodeSong } from './song.ts'

type Optimizer = (
  inputPath: string,
  outputPath: string,
  settings: AssetPipelineSettings,
) => Promise<void>

const optimizerByKind: Record<AssetKind, Optimizer> = {
  model: (input, output, settings) =>
    optimizeModel(input, output, settings.model),
  song: (input, output, settings) => encodeSong(input, output, settings.song),
}

export const optimizeAsset = (
  kind: AssetKind,
  inputPath: string,
  outputPath: string,
  settings: AssetPipelineSettings,
) => optimizerByKind[kind](inputPath, outputPath, settings)
