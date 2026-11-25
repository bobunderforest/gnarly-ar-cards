import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  meshopt,
  prune,
  resample,
  textureCompress,
  weld,
} from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import type { AssetPipelineSettings } from '../config/asset-pipeline.ts'

let modelIo: Promise<NodeIO> | null = null

const createModelIo = async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  })
}

export const optimizeModel = async (
  inputPath: string,
  outputPath: string,
  {
    maxTextureSize,
    textureFormat,
    meshoptLevel,
  }: AssetPipelineSettings['model'],
) => {
  modelIo ??= createModelIo()
  const io = await modelIo
  const document = await io.read(inputPath)
  await document.transform(
    dedup(),
    prune(),
    weld(),
    resample(),
    textureCompress({
      encoder: sharp,
      targetFormat: textureFormat,
      resize: [maxTextureSize, maxTextureSize],
    }),
    meshopt({ encoder: MeshoptEncoder, level: meshoptLevel }),
  )
  await io.write(outputPath, document)
}
