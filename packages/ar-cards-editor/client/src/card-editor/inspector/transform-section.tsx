import { TransformFields } from '@gnarlycode/editor-ui'
import {
  createTransform,
  transformFields,
  type SceneObject,
} from '@gnarlycode/ar-cards'
import { useEditorStore } from '../state/editor-store'

const defaultTransform = createTransform()

export function TransformSection({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  return (
    <TransformFields
      fields={transformFields}
      value={object.transform}
      defaultValue={defaultTransform}
      onChange={(transform) => store.setTransform(object.id, transform)}
    />
  )
}
