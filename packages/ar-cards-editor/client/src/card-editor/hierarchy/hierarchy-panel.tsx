import {
  childrenOf,
  componentOf,
  type ObjectPreset,
  type CardDocument,
  type SceneObject,
} from '@gnarlycode/ar-cards'
import { Button, TreeView, type TreeItem } from '@gnarlycode/editor-ui'
import { useEditorState, useEditorStore } from '../state/editor-store'

const addablePresets: { preset: ObjectPreset; label: string }[] = [
  { preset: 'empty', label: 'Empty' },
  { preset: 'model', label: 'Model' },
  { preset: 'light', label: 'Light' },
  { preset: 'shadowCatcher', label: 'Shadow Catcher' },
]

type HierarchyId = string | null

const iconOf = (object: SceneObject) => {
  if (componentOf(object, 'light')) return '☀'
  if (componentOf(object, 'model')) return '◆'
  if (componentOf(object, 'shadowCatcher')) return '▦'
  return '○'
}

const objectItems = (
  card: CardDocument,
  parentId: string | null,
): TreeItem<HierarchyId>[] =>
  childrenOf(card, parentId).map((object) => ({
    id: object.id,
    label: `${iconOf(object)} ${object.name}`,
    children: objectItems(card, object.id),
  }))

const hierarchyItems = (card: CardDocument): TreeItem<HierarchyId>[] => [
  {
    id: null,
    label: `▣ ${card.title || card.id}`,
    children: objectItems(card, null),
  },
]

export function HierarchyPanel() {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)
  const selectedId = useEditorState((state) => state.selectedId)

  return (
    <aside className="flex h-full flex-col gap-2 overflow-y-auto bg-panel p-8">
      <div className="mb-8 flex flex-wrap gap-4">
        {addablePresets.map(({ preset, label }) => (
          <button key={preset} onClick={() => store.addObject(preset)}>
            + {label}
          </button>
        ))}
      </div>
      <TreeView
        items={hierarchyItems(card)}
        selectedId={selectedId}
        onSelect={store.select}
      />
      {selectedId && (
        <Button
          variant="danger"
          className="mt-auto"
          onClick={() => store.removeObject(selectedId)}
        >
          Delete selected
        </Button>
      )}
    </aside>
  )
}
