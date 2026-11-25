import {
  defaultAssetPipelineSettings,
  type AssetPipelineSettings,
} from './asset-pipeline.ts'
import { defaultEditorSettings, type EditorSettings } from './editor-server.ts'

export const PROJECT_CONFIG_FILE = 'ar-cards.config.ts'

export type ProjectConfig = {
  editor: EditorSettings
  assetPipeline: AssetPipelineSettings
}

export type ProjectConfigOverrides = {
  editor?: Partial<EditorSettings>
  assetPipeline?: {
    model?: Partial<AssetPipelineSettings['model']>
    song?: Partial<AssetPipelineSettings['song']>
    maxUploadBytes?: number
  }
}

export const defineConfig = (overrides: ProjectConfigOverrides) => overrides

export const resolveProjectConfig = (
  overrides: ProjectConfigOverrides = {},
): ProjectConfig => {
  const pipeline = overrides.assetPipeline ?? {}
  return {
    editor: { ...defaultEditorSettings, ...overrides.editor },
    assetPipeline: {
      model: { ...defaultAssetPipelineSettings.model, ...pipeline.model },
      song: { ...defaultAssetPipelineSettings.song, ...pipeline.song },
      maxUploadBytes:
        pipeline.maxUploadBytes ?? defaultAssetPipelineSettings.maxUploadBytes,
    },
  }
}
