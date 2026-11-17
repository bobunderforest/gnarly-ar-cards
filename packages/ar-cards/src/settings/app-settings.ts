import { cardNumberOf } from '../card/document.ts'
import {
  defaultEnvironment,
  parseEnvironment,
  type EnvironmentSettings,
} from './environment.ts'

export type AppSettings = {
  appUrl: string
  environment: EnvironmentSettings
}

export const defaultAppSettings: AppSettings = {
  appUrl: '',
  environment: defaultEnvironment,
}

export const PRELOAD_PARAM = 'preload'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const isValidAppUrl = (url: string) => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export const parseAppSettings = (value: unknown): AppSettings => {
  if (!isRecord(value)) throw new Error('Settings must be an object')
  const appUrl = typeof value.appUrl === 'string' ? value.appUrl.trim() : ''
  if (appUrl && !isValidAppUrl(appUrl))
    throw new Error('App URL must start with https:// or http://')
  return { appUrl, environment: parseEnvironment(value.environment) }
}

const preloadValueFor = (cardId: string) =>
  String(cardNumberOf(cardId) ?? cardId)

export const cardQrUrl = (settings: AppSettings, cardId: string) => {
  if (!isValidAppUrl(settings.appUrl)) return null
  const url = new URL(settings.appUrl)
  url.searchParams.set(PRELOAD_PARAM, preloadValueFor(cardId))
  return url.toString()
}
