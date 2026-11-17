declare module '@8thwall/image-target-cli/src/crop.js' {
  export type ImageSize = { width: number; height: number }

  export type CropGeometry = {
    left: number
    top: number
    width: number
    height: number
    isRotated: boolean
    originalWidth: number
    originalHeight: number
  }

  export function getDefaultCrop(
    metadata: ImageSize,
    isRotated: boolean,
  ): CropGeometry

  export function validateCrop(
    crop: CropGeometry,
    metadata: ImageSize,
  ): string[]
}

declare module '@8thwall/image-target-cli/src/apply.js' {
  import type { Sharp } from 'sharp'
  import type { CropGeometry } from '@8thwall/image-target-cli/src/crop.js'

  export function applyCrop(
    image: Sharp,
    crop: { type: 'PLANAR'; geometry: CropGeometry },
    folder: string,
    name: string,
    overwriteFiles: boolean,
  ): Promise<{ dataPath: string }>
}
