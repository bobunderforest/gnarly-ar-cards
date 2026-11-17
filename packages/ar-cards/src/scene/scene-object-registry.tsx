import { createContext, useContext } from 'react'
import type { Object3D } from 'three'
import { CARD_CENTER_TARGET } from '../../shared/card/schema'

export class SceneObjectRegistry {
  private readonly objects = new Map<string, Object3D>()

  register(objectId: string, object: Object3D | null) {
    if (object) this.objects.set(objectId, object)
    else this.objects.delete(objectId)
  }

  registerCardCenter = (object: Object3D | null) =>
    this.register(CARD_CENTER_TARGET, object)

  find(objectId: string | null) {
    return objectId === null ? null : (this.objects.get(objectId) ?? null)
  }
}

export const SceneObjectRegistryContext =
  createContext<SceneObjectRegistry | null>(null)

export const useSceneObjectRegistry = () => {
  const registry = useContext(SceneObjectRegistryContext)
  if (!registry) throw new Error('useSceneObjectRegistry outside CardObjects')
  return registry
}
