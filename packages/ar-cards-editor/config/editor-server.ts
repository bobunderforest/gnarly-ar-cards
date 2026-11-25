export const editorServerConfig = {
  apiPrefix: '/api',
  maxMarkerUploadBytes: 25 * 1024 * 1024,
  maxDocumentBytes: 2 * 1024 * 1024,
} as const

export type EditorSettings = {
  port: number
}

export const defaultEditorSettings: EditorSettings = {
  port: 4000,
}
