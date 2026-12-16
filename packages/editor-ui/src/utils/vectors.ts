import type { Vector3 } from '../types.ts'
import { roundTo } from './numbers.ts'

export const sameVector = (a: Vector3, b: Vector3) =>
  a.every((value, index) => value === b[index])

export const withAxisValue = (
  vector: Vector3,
  axisIndex: number,
  axisValue: number,
): Vector3 =>
  vector.map((value, index) =>
    index === axisIndex ? axisValue : value,
  ) as Vector3

export const scaledUniformly = (
  vector: Vector3,
  axisIndex: number,
  axisValue: number,
  decimals: number,
): Vector3 => {
  const previous = vector[axisIndex]!
  if (previous === 0) return [axisValue, axisValue, axisValue]
  const ratio = axisValue / previous
  return vector.map((value, index) =>
    index === axisIndex ? axisValue : roundTo(value * ratio, decimals),
  ) as Vector3
}
