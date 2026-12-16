import type { ImageTargetDetail } from './types.ts'

export type ImageTargetEvent = 'found' | 'updated' | 'lost'
type Listener = (event: ImageTargetEvent, detail: ImageTargetDetail) => void

const listeners = new Map<string, Set<Listener>>()
const allTargetsListeners = new Set<Listener>()

export function subscribeImageTarget(name: string, listener: Listener) {
  let set = listeners.get(name)
  if (!set) listeners.set(name, (set = new Set()))
  set.add(listener)
  return () => {
    set.delete(listener)
  }
}

export function subscribeAllImageTargets(listener: Listener) {
  allTargetsListeners.add(listener)
  return () => {
    allTargetsListeners.delete(listener)
  }
}

export function emitImageTarget(
  event: ImageTargetEvent,
  detail: ImageTargetDetail,
) {
  listeners.get(detail.name)?.forEach((listener) => listener(event, detail))
  allTargetsListeners.forEach((listener) => listener(event, detail))
}
