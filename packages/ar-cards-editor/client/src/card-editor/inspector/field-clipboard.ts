import {
  isStruct,
  type PropertyStruct,
  type PropertyValue,
} from '@gnarlycode/editor-ui'
import type { AnyFieldSpec } from '@gnarlycode/ar-cards'

const HEX_COLOR = /^#[0-9a-f]{6}$/i

export const fieldValueFrom = (
  field: AnyFieldSpec,
  value: PropertyValue,
): { accepted: boolean; value?: unknown } => {
  switch (field.kind) {
    case 'number':
      return { accepted: typeof value === 'number', value }
    case 'boolean':
      return { accepted: typeof value === 'boolean', value }
    case 'color':
      return {
        accepted: typeof value === 'string' && HEX_COLOR.test(value),
        value,
      }
    case 'select': {
      const option = field.options.find(
        (candidate) => String(candidate.value) === String(value),
      )
      return { accepted: option !== undefined, value: option?.value }
    }
    case 'asset':
    case 'objectRef':
      return {
        accepted: value === null || typeof value === 'string',
        value,
      }
  }
}

export const fieldsFromStruct = (
  fields: AnyFieldSpec[],
  value: PropertyValue,
): Record<string, unknown> | null => {
  if (!isStruct(value)) return null
  const patch: Record<string, unknown> = {}
  for (const field of fields) {
    if (!(field.key in value)) continue
    const result = fieldValueFrom(field, value[field.key]!)
    if (result.accepted) patch[field.key] = result.value
  }
  return Object.keys(patch).length ? patch : null
}

export const fieldsToStruct = (
  fields: AnyFieldSpec[],
  values: Record<string, unknown>,
): PropertyStruct =>
  Object.fromEntries(
    fields.map((field) => [field.key, values[field.key] as PropertyValue]),
  )
