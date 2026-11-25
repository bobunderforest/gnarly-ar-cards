import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { AssetPipelineSettings } from '../config/asset-pipeline.ts'

const run = promisify(execFile)

export const isFfmpegAvailable = () =>
  run('ffmpeg', ['-version']).then(
    () => true,
    () => false,
  )

export const encodeSong = async (
  inputPath: string,
  outputPath: string,
  { codec, bitrate }: AssetPipelineSettings['song'],
) => {
  if (!(await isFfmpegAvailable()))
    throw new Error('ffmpeg not found on PATH. Install it to import songs.')
  await run('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    inputPath,
    '-vn',
    '-c:a',
    codec,
    '-b:a',
    bitrate,
    '-movflags',
    '+faststart',
    outputPath,
  ])
}
