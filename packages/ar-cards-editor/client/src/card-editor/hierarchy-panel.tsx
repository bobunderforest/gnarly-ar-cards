import {
  childrenOf,
  componentOf,
  type ObjectPreset,
} from '../../../../shared/card/document'
import type { CardDocument, SceneObject } from '../../../../shared/card/schema'
import { useEditorState, useEditorStore } from './editor-store'

const addablePresets: { preset: ObjectPreset; label: string }[] = [
  { preset: 'empty', label: 'Empty' },
  { preset: 'model', label: 'Model' },
  { preset: 'light', label: 'Light' },
  { preset: 'shadowCatcher', label: 'Shadow Catcher' },
]

const INDENT_PX = 14

const iconOf = (object: SceneObject) => {
  if (componentOf(object, 'light')) return '☀'
  if (componentOf(object, 'model')) return '◆'
  if (componentOf(object, 'shadowCatcher')) return '▦'
  return '○'
}

export function HierarchyPanel() {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)
  const selectedId = useEditorState((state) => state.selectedId)

  return (
    <aside className="panel hierarchy">
      <h2 className="panel-title">Hierarchy</h2>
      <div className="hierarchy-actions">
        {addablePresets.map(({ preset, label }) => (
          <button key={preset} onClick={() => store.addObject(preset)}>
            + {label}
          </button>
        ))}
      </div>
      <button
        className={`tree-row card-root ${selectedId === null ? 'selected' : ''}`}
        onClick={() => store.select(null)}
      >
        ▣ {card.title || card.id}
      </button>
      <ObjectTree
        card={card}
        parentId={null}
        depth={1}
        selectedId={selectedId}
      />
      {selectedId && (
        <button
          className="danger hierarchy-delete"
          onClick={() => store.removeObject(selectedId)}
        >
          Delete selected
        </button>
      )}
    </aside>
  )
}

function ObjectTree({
  card,
  parentId,
  depth,
  selectedId,
}: {
  card: CardDocument
  parentId: string | null
  depth: number
  selectedId: string | null
}) {
  const store = useEditorStore()
  return childrenOf(card, parentId).map((object) => (
    <div key={object.id}>
      <button
        className={`tree-row ${object.id === selectedId ? 'selected' : ''}`}
        style={{ paddingLeft: depth * INDENT_PX }}
        onClick={() => store.select(object.id)}
      >
        {iconOf(object)} {object.name}
      </button>
      <ObjectTree
        card={card}
        parentId={object.id}
        depth={depth + 1}
        selectedId={selectedId}
      />
    </div>
  ))
}
