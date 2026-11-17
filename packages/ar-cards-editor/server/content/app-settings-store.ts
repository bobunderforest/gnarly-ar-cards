import { readFile, writeFile } from 'node:fs/promises'
import { contentLayout } from '../../../config/content-layout.ts'
import {
  defaultAppSettings,
  parseAppSettings,
  type AppSettings,
} from '../../../shared/settings/app-settings.ts'
import { badRequest } from '../http/http-error.ts'
import { absolutePath } from '../paths.ts'

const settingsPath = absolutePath(contentLayout.appSettingsFile)

export const readAppSettings = async (): Promise<AppSettings> => {
  const text = await readFile(settingsPath, 'utf8').catch(() => null)
  return text === null ? defaultAppSettings : parseAppSettings(JSON.parse(text))
}

export const saveAppSettings = async (value: unknown) => {
  let settings: AppSettings
  try {
    settings = parseAppSettings(value)
  } catch (error) {
    throw badRequest((error as Error).message)
  }
  await writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`)
  return settings
}
