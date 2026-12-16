import { useSyncExternalStore } from 'react'

type DevSettings = {
  worldTracking: boolean
  debugOverlay: boolean
}

type Listener = () => void

const STORAGE_KEY = 'ar-cards:dev-settings'

const defaults: DevSettings = {
  worldTracking: true,
  debugOverlay: false,
}

const readStoredSettings = (): Partial<DevSettings> => {
  if (!import.meta.env.DEV) return {}
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

const storeSettings = (settings: DevSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    return
  }
}

let currentSettings: DevSettings = { ...defaults, ...readStoredSettings() }
const listeners = new Set<Listener>()

const subscribe = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSettings = () => currentSettings

export const useDevSettings = () => useSyncExternalStore(subscribe, getSettings)

export const changeDevSetting = <Key extends keyof DevSettings>(
  key: Key,
  value: DevSettings[Key],
) => {
  currentSettings = { ...currentSettings, [key]: value }
  storeSettings(currentSettings)
  listeners.forEach((listener) => listener())
}
