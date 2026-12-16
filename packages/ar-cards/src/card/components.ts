import type { AssetKind } from '../config/content-layout.ts'
import { cardDefaults } from '../config/card-defaults.ts'
import type {
  Component,
  ComponentOfType,
  SceneObject,
  ComponentType,
  Transform,
  Vector3Tuple,
} from './schema.ts'

export type SliderRange = { min: number; max: number; step: number }

export type FieldKind =
  | ({ kind: 'number' } & SliderRange)
  | { kind: 'color' }
  | { kind: 'boolean' }
  | { kind: 'select'; options: { value: string | number; label: string }[] }
  | { kind: 'asset'; assetKind: AssetKind }
  | { kind: 'objectRef'; noneLabel: string; includeCardCenter: boolean }

export type FieldSpec<T> = {
  key: Exclude<keyof T, 'type'> & string
  label: string
  isVisible?: (component: T, object: SceneObject) => boolean
} & FieldKind

export type ComponentDefinition<T extends ComponentType> = {
  label: string
  create: () => ComponentOfType<T>
  fields: FieldSpec<ComponentOfType<T>>[]
}

export const componentDefinitions: {
  [T in ComponentType]: ComponentDefinition<T>
} = {
  rotationMover: {
    label: 'Rotation Mover',
    create: () => ({
      type: 'rotationMover',
      enabled: true,
      axis: 'y',
      speed: 90,
      phaseDegrees: 0,
    }),
    fields: [
      { key: 'enabled', label: 'Enabled', kind: 'boolean' },
      {
        key: 'axis',
        label: 'Local axis',
        kind: 'select',
        options: [
          { value: 'x', label: 'X' },
          { value: 'y', label: 'Y' },
          { value: 'z', label: 'Z' },
        ],
      },
      {
        key: 'speed',
        label: 'Speed (°/s)',
        kind: 'number',
        min: -720,
        max: 720,
        step: 1,
      },
      {
        key: 'phaseDegrees',
        label: 'Phase (°)',
        kind: 'number',
        min: 0,
        max: 360,
        step: 1,
      },
    ],
  },
  linearMover: {
    label: 'Linear Mover',
    create: () => ({
      type: 'linearMover',
      enabled: true,
      offsetX: 0,
      offsetY: 0.1,
      offsetZ: 0,
      duration: 2,
      phaseDegrees: 0,
    }),
    fields: [
      { key: 'enabled', label: 'Enabled', kind: 'boolean' },
      {
        key: 'offsetX',
        label: 'Travel X',
        kind: 'number',
        min: -5,
        max: 5,
        step: 0.01,
      },
      {
        key: 'offsetY',
        label: 'Travel Y',
        kind: 'number',
        min: -5,
        max: 5,
        step: 0.01,
      },
      {
        key: 'offsetZ',
        label: 'Travel Z',
        kind: 'number',
        min: -5,
        max: 5,
        step: 0.01,
      },
      {
        key: 'duration',
        label: 'Loop (s)',
        kind: 'number',
        min: 0.01,
        max: 60,
        step: 0.01,
      },
      {
        key: 'phaseDegrees',
        label: 'Phase (°)',
        kind: 'number',
        min: 0,
        max: 360,
        step: 1,
      },
    ],
  },
  model: {
    label: 'Model',
    create: () => ({
      type: 'model',
      file: null,
      largestDimension: cardDefaults.modelLargestDimension,
      insideOnly: false,
    }),
    fields: [
      { key: 'file', label: 'File', kind: 'asset', assetKind: 'model' },
      {
        key: 'largestDimension',
        label: 'Fit size',
        kind: 'number',
        min: 0.05,
        max: 2,
        step: 0.01,
      },
      { key: 'insideOnly', label: 'Inside only', kind: 'boolean' },
    ],
  },
  light: {
    label: 'Light',
    create: () => ({
      type: 'light',
      kind: 'point',
      color: cardDefaults.lightColor,
      intensity: cardDefaults.pointLightIntensity,
      distance: cardDefaults.pointLightDistance,
      decay: cardDefaults.lightDecay,
      aimTargetId: null,
    }),
    fields: [
      {
        key: 'kind',
        label: 'Kind',
        kind: 'select',
        options: [
          { value: 'point', label: 'Point' },
          { value: 'directional', label: 'Directional' },
        ],
      },
      { key: 'color', label: 'Color', kind: 'color' },
      {
        key: 'intensity',
        label: 'Intensity',
        kind: 'number',
        min: 0,
        max: 10,
        step: 0.05,
      },
      {
        key: 'distance',
        label: 'Range',
        kind: 'number',
        min: 0,
        max: 10,
        step: 0.05,
        isVisible: (light) => light.kind === 'point',
      },
      {
        key: 'decay',
        label: 'Falloff',
        kind: 'number',
        min: 0,
        max: 2,
        step: 0.05,
        isVisible: (light) => light.kind === 'point',
      },
      {
        key: 'aimTargetId',
        label: 'Aim at',
        kind: 'objectRef',
        noneLabel: 'Own rotation (−Y)',
        includeCardCenter: true,
        isVisible: (light) => light.kind === 'directional',
      },
    ],
  },
  shadow: {
    label: 'Shadow',
    create: () => ({
      type: 'shadow',
      castShadow: true,
      receiveShadow: false,
      castOnCatcher: true,
      ...cardDefaults.shadow,
    }),
    fields: [
      {
        key: 'castShadow',
        label: 'Cast',
        kind: 'boolean',
        isVisible: (_, object) => hasLight(object) || hasModel(object),
      },
      {
        key: 'castOnCatcher',
        label: 'On catcher',
        kind: 'boolean',
        isVisible: (shadow, object) => shadow.castShadow && hasModel(object),
      },
      {
        key: 'receiveShadow',
        label: 'Receive',
        kind: 'boolean',
        isVisible: (_, object) => hasModel(object),
      },
      {
        key: 'mapSize',
        label: 'Resolution',
        kind: 'select',
        options: [512, 1024, 2048, 4096].map((size) => ({
          value: size,
          label: `${size} px`,
        })),
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
      {
        key: 'softness',
        label: 'Softness',
        kind: 'number',
        min: 0,
        max: 8,
        step: 0.1,
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
      {
        key: 'coverage',
        label: 'Area',
        kind: 'number',
        min: 0.25,
        max: 4,
        step: 0.05,
        isVisible: (shadow, object) =>
          shadow.castShadow && hasDirectionalLight(object),
      },
      {
        key: 'near',
        label: 'Near',
        kind: 'number',
        min: 0.001,
        max: 1,
        step: 0.001,
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
      {
        key: 'far',
        label: 'Far',
        kind: 'number',
        min: 0.5,
        max: 20,
        step: 0.1,
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
      {
        key: 'bias',
        label: 'Bias',
        kind: 'number',
        min: -0.005,
        max: 0.005,
        step: 0.0001,
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
      {
        key: 'normalBias',
        label: 'Normal bias',
        kind: 'number',
        min: 0,
        max: 0.1,
        step: 0.001,
        isVisible: (shadow, object) => shadow.castShadow && hasLight(object),
      },
    ],
  },
  shadowCatcher: {
    label: 'Shadow Catcher',
    create: () => ({
      type: 'shadowCatcher',
      enabled: true,
      size: cardDefaults.shadowCatcher.size,
      opacity: cardDefaults.shadowCatcher.opacity,
    }),
    fields: [
      { key: 'enabled', label: 'Enabled', kind: 'boolean' },
      {
        key: 'size',
        label: 'Size',
        kind: 'number',
        min: 0.5,
        max: 6,
        step: 0.05,
      },
      {
        key: 'opacity',
        label: 'Darkness',
        kind: 'number',
        min: 0,
        max: 1,
        step: 0.01,
      },
    ],
  },
}

const lightOf = (object: SceneObject) =>
  object.components.find((component) => component.type === 'light')

const hasLight = (object: SceneObject) => lightOf(object) !== undefined

const hasDirectionalLight = (object: SceneObject) =>
  lightOf(object)?.kind === 'directional'

const hasModel = (object: SceneObject) =>
  object.components.some((component) => component.type === 'model')

export const componentTypes = Object.keys(
  componentDefinitions,
) as ComponentType[]

export const definitionOf = <T extends ComponentType>(type: T) =>
  componentDefinitions[type] as ComponentDefinition<T>

export type AnyFieldSpec = {
  key: string
  label: string
  isVisible?: (component: Component, object: SceneObject) => boolean
} & FieldKind

export const visibleFieldsOf = (component: Component, object: SceneObject) =>
  (definitionOf(component.type).fields as unknown as AnyFieldSpec[]).filter(
    (field) => field.isVisible?.(component, object) ?? true,
  )

export type TransformFieldSpec = {
  key: keyof Transform
  label: string
  dragStepPerPixel: number
  unitSuffix?: string
  supportsUniformLock?: boolean
}

export const transformFields: TransformFieldSpec[] = [
  { key: 'position', label: 'Location', dragStepPerPixel: 0.002 },
  {
    key: 'rotationDegrees',
    label: 'Rotation',
    dragStepPerPixel: 0.5,
    unitSuffix: '°',
  },
  {
    key: 'scale',
    label: 'Scale',
    dragStepPerPixel: 0.005,
    supportsUniformLock: true,
  },
]

const uniform = (value: number): Vector3Tuple => [value, value, value]

export const createTransform = (
  overrides: Partial<Transform> = {},
): Transform => ({
  position: uniform(0),
  rotationDegrees: uniform(0),
  scale: uniform(1),
  ...overrides,
})
