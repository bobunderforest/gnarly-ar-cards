import { useSyncExternalStore } from 'react'
import type { AppSettings } from '../../../../shared/settings/app-settings'
import type { EnvironmentSettings } from '../../../../shared/settings/environment'
import { editorApi } from '../api-client'

type Listener = () => void

const AUTOSAVE_DELAY_MS = 500

let settings: AppSettings | null = null
let saveError: string | null = null
let loading: Promise<void> | null = null
let pendingAutosave: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<Listener>()

const notify = () => listeners.forEach((listener) => listener())

const publish = (next: AppSettings) => {
  settings = next
  notify()
}

const loadOnce = () => {
  loading ??= editorApi
    .getSettings()
    .then(publish)
    .catch(() => {
      loading = null
    })
}

const subscribe = (listener: Listener) => {
  listeners.add(listener)
  loadOnce()
  return () => void listeners.delete(listener)
}

export const useAppSettings = () =>
  useSyncExternalStore(subscribe, () => settings)

export const useAppSettingsSaveError = () =>
  useSyncExternalStore(subscribe, () => saveError)

export const saveAppSettings = async (next: AppSettings) =>
  publish(await editorApi.saveSettings(next))

const autosave = async () => {
  pendingAutosave = null
  if (!settings) return
  try {
    await editorApi.saveSettings(settings)
    saveError = null
  } catch (reason) {
    saveError = (reason as Error).message
  }
  notify()
}

export const editEnvironment = (patch: Partial<EnvironmentSettings>) => {
  if (!settings) return
  publish({ ...settings, environment: { ...settings.environment, ...patch } })
  if (pendingAutosave) clearTimeout(pendingAutosave)
  pendingAutosave = setTimeout(autosave, AUTOSAVE_DELAY_MS)
}
