import type { ReactNode } from 'react'
import { cns } from '../../utils/classnames.ts'

export type TreeItem<Id> = {
  id: Id
  label: ReactNode
  children?: TreeItem<Id>[]
}

type Props<Id> = {
  items: TreeItem<Id>[]
  selectedId: Id
  onSelect: (id: Id) => void
  indent?: number
}

const DEFAULT_INDENT_PX = 14

export function TreeView<Id>({
  items,
  selectedId,
  onSelect,
  indent = DEFAULT_INDENT_PX,
}: Props<Id>) {
  return (
    <div role="tree">
      <TreeLevel
        items={items}
        depth={0}
        selectedId={selectedId}
        onSelect={onSelect}
        indent={indent}
      />
    </div>
  )
}

function TreeLevel<Id>({
  items,
  depth,
  selectedId,
  onSelect,
  indent,
}: Required<Props<Id>> & { depth: number }) {
  return items.map((item) => {
    const isSelected = item.id === selectedId
    return (
      <div key={String(item.id)}>
        <button
          role="treeitem"
          aria-selected={isSelected}
          className={cns(
            'block w-full truncate border-transparent bg-transparent text-left',
            isSelected && 'border-accent bg-selection',
          )}
          style={{ paddingLeft: depth * indent }}
          onClick={() => onSelect(item.id)}
        >
          {item.label}
        </button>
        {item.children && (
          <TreeLevel
            items={item.children}
            depth={depth + 1}
            selectedId={selectedId}
            onSelect={onSelect}
            indent={indent}
          />
        )}
      </div>
    )
  })
}
