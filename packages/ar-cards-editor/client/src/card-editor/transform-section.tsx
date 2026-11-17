import { useState } from 'react'
import {
  createTransform,
  transformFields,
} from '../../../../shared/card/components'
import type { SceneObject, Transform } from '../../../../shared/card/schema'
import {
  structToVector,
  usePropertyClipboard,
  vectorToStruct,
  type PropertyStruct,
  type PropertyValue,
} from './property-clipboard'
import { useEditorStore } from './editor-store'
import { TransformRow } from './transform-fields'

const defaultTransform = createTransform()

export function TransformSection({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  const [uniformScaleLocked, setUniformScaleLocked] = useState(false)

  const clipboard = usePropertyClipboard({
    copy: () => transformToStruct(object.transform),
    paste: (pasted) => {
      const transform = structToTransform(pasted)
      if (transform) store.setTransform(object.id, transform)
      return transform !== null
    },
  })

  const rows = transformFields.map((field) => (
    <TransformRow
      key={field.key}
      field={field}
      value={object.transform[field.key]}
      defaultValue={defaultTransform[field.key]}
      uniformLocked={uniformScaleLocked}
      onToggleUniformLock={() => setUniformScaleLocked((locked) => !locked)}
      onChange={(value) =>
        store.setTransform(object.id, {
          ...object.transform,
          [field.key]: value,
        })
      }
    />
  ))

  return (
    <>
      <h3 {...clipboard}>Transform</h3>
      {rows}
    </>
  )
}

const transformToStruct = (transform: Transform): PropertyStruct =>
  Object.fromEntries(
    transformFields.map((field) => [
      field.label,
      vectorToStruct(transform[field.key]),
    ]),
  )

const structToTransform = (value: PropertyValue): Transform | null => {
  if (typeof value !== 'object' || value === null) return null
  const entries = transformFields.map(
    (field) => [field.key, structToVector(value[field.label] ?? null)] as const,
  )
  return entries.every(([, vector]) => vector)
    ? (Object.fromEntries(entries) as Transform)
    : null
}
