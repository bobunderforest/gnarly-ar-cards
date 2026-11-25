export type AssetPipelineSettings = {
  model: {
    maxTextureSize: number
    textureFormat: 'webp' | 'avif' | 'png' | 'jpeg'
    meshoptLevel: 'medium' | 'high'
  }
  song: {
    codec: string
    bitrate: string
  }
  maxUploadBytes: number
}

export const defaultAssetPipelineSettings: AssetPipelineSettings = {
  model: {
    maxTextureSize: 1024,
    textureFormat: 'webp',
    meshoptLevel: 'medium',
  },
  song: {
    codec: 'aac',
    bitrate: '128k',
  },
  maxUploadBytes: 200 * 1024 * 1024,
}
