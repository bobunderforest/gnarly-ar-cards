import { useState } from 'react'
import type {
  PropertyStruct,
  PropertyValue,
} from '../../clipboard/property-text.ts'
import {
  structToVector,
  vectorToStruct,
} from '../../clipboard/vector-struct.ts'
import { usePropertyClipboard } from '../../hooks/use-property-clipboard.ts'
import type { Vector3 } from '../../types.ts'
import { SectionHeading } from '../layout/section-heading.tsx'
import { VectorField } from './vector-field.tsx'

export type TransformFieldSpec<Key extends string> = {
  key: Key
  label: string
  dragStepPerPixel: number
  unitSuffix?: string
  supportsUniformLock?: boolean
}

export type TransformValue<Key extends string> = Record<Key, Vector3>

type TransformFieldsProps<Key extends string> = {
  title?: string
  fields: TransformFieldSpec<Key>[]
  value: TransformValue<Key>
  defaultValue: TransformValue<Key>
  onChange: (value: TransformValue<Key>) => void
}

export function TransformFields<Key extends string>({
  title = 'Transform',
  fields,
  value,
  defaultValue,
  onChange,
}: TransformFieldsProps<Key>) {
  const [uniformLocked, setUniformLocked] = useState(false)
  const uniformLock = {
    locked: uniformLocked,
    onToggle: () => setUniformLocked((locked) => !locked),
  }

  const clipboard = usePropertyClipboard({
    copy: () => transformToStruct(fields, value),
    paste: (pasted) => {
      const transform = structToTransform(fields, pasted)
      if (transform) onChange(transform)
      return transform !== null
    },
  })

  return (
    <>
      <SectionHeading {...clipboard}>{title}</SectionHeading>
      {fields.map((field) => (
        <VectorField
          key={field.key}
          label={field.label}
          value={value[field.key]}
          defaultValue={defaultValue[field.key]}
          dragStepPerPixel={field.dragStepPerPixel}
          unitSuffix={field.unitSuffix}
          uniformLock={field.supportsUniformLock ? uniformLock : undefined}
          onChange={(vector) => onChange({ ...value, [field.key]: vector })}
        />
      ))}
    </>
  )
}

const transformToStruct = <Key extends string>(
  fields: TransformFieldSpec<Key>[],
  value: TransformValue<Key>,
): PropertyStruct =>
  Object.fromEntries(
    fields.map((field) => [field.label, vectorToStruct(value[field.key])]),
  )

const structToTransform = <Key extends string>(
  fields: TransformFieldSpec<Key>[],
  pasted: PropertyValue,
): TransformValue<Key> | null => {
  if (typeof pasted !== 'object' || pasted === null) return null
  const entries = fields.map(
    (field) =>
      [field.key, structToVector(pasted[field.label] ?? null)] as const,
  )
  return entries.every(([, vector]) => vector)
    ? (Object.fromEntries(entries) as TransformValue<Key>)
    : null
}
