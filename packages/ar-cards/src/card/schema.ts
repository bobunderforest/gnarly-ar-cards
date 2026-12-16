export const CARD_DOCUMENT_VERSION = 5

export const CARD_CENTER_TARGET = 'card-center'

export type Vector3Tuple = [number, number, number]

export type Transform = {
  position: Vector3Tuple
  rotationDegrees: Vector3Tuple
  scale: Vector3Tuple
}

export type ModelComponent = {
  type: 'model'
  file: string | null
  largestDimension: number
  insideOnly: boolean
}

export type LightKind = 'point' | 'directional'

export type LightComponent = {
  type: 'light'
  kind: LightKind
  color: string
  intensity: number
  distance: number
  decay: number
  aimTargetId: string | null
}

export type ShadowComponent = {
  type: 'shadow'
  castShadow: boolean
  receiveShadow: boolean
  castOnCatcher: boolean
  mapSize: number
  bias: number
  normalBias: number
  softness: number
  coverage: number
  near: number
  far: number
}

export type ShadowCatcherComponent = {
  type: 'shadowCatcher'
  enabled: boolean
  size: number
  opacity: number
}

export type RotationMoverComponent = {
  type: 'rotationMover'
  enabled: boolean
  axis: 'x' | 'y' | 'z'
  speed: number
  phaseDegrees: number
}

export type LinearMoverComponent = {
  type: 'linearMover'
  enabled: boolean
  offsetX: number
  offsetY: number
  offsetZ: number
  duration: number
  phaseDegrees: number
}

export type Component =
  | ModelComponent
  | LightComponent
  | ShadowComponent
  | ShadowCatcherComponent
  | RotationMoverComponent
  | LinearMoverComponent

export type ComponentType = Component['type']

export type ComponentOfType<T extends ComponentType> = Extract<
  Component,
  { type: T }
>

export type SceneObject = {
  id: string
  name: string
  parentId: string | null
  transform: Transform
  components: Component[]
}

export type CardDocument = {
  version: typeof CARD_DOCUMENT_VERSION
  id: string
  title: string
  song: string | null
  objects: SceneObject[]
}

export type MarkerInfo = {
  imageUrl: string
  thumbnailUrl: string
  widthOverHeight: number
  updated: number
}

export type CardSummary = {
  id: string
  title: string
  objectCount: number
  marker: MarkerInfo | null
}

export type CardDetails = {
  document: CardDocument
  marker: MarkerInfo | null
}
