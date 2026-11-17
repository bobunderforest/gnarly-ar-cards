export const editorServerConfig = {
  port: 4000,
  apiPrefix: '/api',
  maxMarkerUploadBytes: 25 * 1024 * 1024,
  maxDocumentBytes: 2 * 1024 * 1024,
} as const
