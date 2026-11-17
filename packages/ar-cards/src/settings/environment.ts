import type { FieldSpec } from '../card/components.ts'

export type EnvironmentSettings = {
  skyColor: string
  ambientIntensity: number
  sunColor: string
  sunIntensity: number
  sunSize: number
  sunDistance: number
  sunElevationDegrees: number
  sunAzimuthDegrees: number
  groundColor: string
  groundIntensity: number
  groundDepth: number
  groundSize: number
  resolution: number
}

export const defaultEnvironment: EnvironmentSettings = {
  skyColor: '#9fd3ff',
  ambientIntensity: 0.3,
  sunColor: '#fff1c9',
  sunIntensity: 8,
  sunSize: 2,
  sunDistance: 7.8,
  sunElevationDegrees: 50.19,
  sunAzimuthDegrees: 53.13,
  groundColor: '#8fbf6a',
  groundIntensity: 1,
  groundDepth: 5,
  groundSize: 40,
  resolution: 256,
}

export const environmentFields: FieldSpec<EnvironmentSettings>[] = [
  { key: 'skyColor', label: 'Sky color', kind: 'color' },
  {
    key: 'ambientIntensity',
    label: 'Ambient',
    kind: 'number',
    min: 0,
    max: 2,
    step: 0.01,
  },
  { key: 'sunColor', label: 'Sun color', kind: 'color' },
  {
    key: 'sunIntensity',
    label: 'Sun glow',
    kind: 'number',
    min: 0,
    max: 20,
    step: 0.1,
  },
  {
    key: 'sunSize',
    label: 'Sun size',
    kind: 'number',
    min: 0.1,
    max: 10,
    step: 0.1,
  },
  {
    key: 'sunDistance',
    label: 'Sun distance',
    kind: 'number',
    min: 1,
    max: 30,
    step: 0.1,
  },
  {
    key: 'sunElevationDegrees',
    label: 'Sun height',
    kind: 'number',
    min: -10,
    max: 90,
    step: 0.5,
  },
  {
    key: 'sunAzimuthDegrees',
    label: 'Sun bearing',
    kind: 'number',
    min: -180,
    max: 180,
    step: 1,
  },
  { key: 'groundColor', label: 'Ground color', kind: 'color' },
  {
    key: 'groundIntensity',
    label: 'Ground glow',
    kind: 'number',
    min: 0,
    max: 5,
    step: 0.05,
  },
  {
    key: 'groundDepth',
    label: 'Ground depth',
    kind: 'number',
    min: 0.5,
    max: 20,
    step: 0.1,
  },
  {
    key: 'groundSize',
    label: 'Ground size',
    kind: 'number',
    min: 1,
    max: 100,
    step: 1,
  },
  {
    key: 'resolution',
    label: 'Reflections',
    kind: 'select',
    options: [64, 128, 256, 512].map((size) => ({
      value: size,
      label: `${size} px`,
    })),
  },
]

const sameTypeOrDefault = <T>(value: unknown, fallback: T): T =>
  typeof value === typeof fallback ? (value as T) : fallback

export const parseEnvironment = (value: unknown): EnvironmentSettings => {
  const stored = (
    typeof value === 'object' && value !== null ? value : {}
  ) as Record<string, unknown>
  return Object.fromEntries(
    Object.entries(defaultEnvironment).map(([key, fallback]) => [
      key,
      sameTypeOrDefault(stored[key], fallback),
    ]),
  ) as EnvironmentSettings
}

const degreesToRadians = Math.PI / 180

export const sunHighlightPosition = (
  environment: EnvironmentSettings,
): [number, number, number] => {
  const elevation = environment.sunElevationDegrees * degreesToRadians
  const azimuth = environment.sunAzimuthDegrees * degreesToRadians
  const horizontal = Math.cos(elevation) * environment.sunDistance
  return [
    Math.sin(azimuth) * horizontal,
    Math.sin(elevation) * environment.sunDistance,
    Math.cos(azimuth) * horizontal,
  ]
}
