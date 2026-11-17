export const assetPipelineConfig = {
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
} as const
