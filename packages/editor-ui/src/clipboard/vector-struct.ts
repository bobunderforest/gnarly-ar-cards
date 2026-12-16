import type { Vector3 } from '../types.ts'
import {
  isStruct,
  type PropertyStruct,
  type PropertyValue,
} from './property-text.ts'

const AXIS_NAMES = ['X', 'Y', 'Z'] as const

export const vectorToStruct = (vector: Vector3): PropertyStruct =>
  Object.fromEntries(AXIS_NAMES.map((axis, index) => [axis, vector[index]!]))

export const structToVector = (value: PropertyValue): Vector3 | null => {
  if (!isStruct(value)) return null
  const axes = AXIS_NAMES.map((axis) => value[axis])
  return axes.every((axis) => typeof axis === 'number')
    ? (axes as Vector3)
    : null
}
