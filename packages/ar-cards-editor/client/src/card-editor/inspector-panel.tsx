import { useEffect, useState, type ChangeEvent } from 'react'
import {
  componentTypes,
  definitionOf,
  visibleFieldsOf,
  type AnyFieldSpec,
} from '../../../../shared/card/components'
import {
  canReparent,
  findObject,
  isValidCardId,
} from '../../../../shared/card/document'
import { CardQrSection } from './card-qr-section'
import {
  type Component,
  type ComponentType,
  type SceneObject,
} from '../../../../shared/card/schema'
import { editorApi } from '../api-client'
import { useEditorState, useEditorStore } from './editor-store'
import { TransformSection } from './transform-section'
import {
  ClipboardFieldRow,
  PropertyFieldRow,
  PropertyFields,
  PropertySectionHeader,
} from './property-fields'
import { usePropertyClipboard, type PropertyValue } from './property-clipboard'
import {
  editEnvironment,
  useAppSettings,
  useAppSettingsSaveError,
} from '../settings/app-settings-store'
import {
  defaultEnvironment,
  environmentFields,
} from '../../../../shared/settings/environment'
import { Select } from './field-inputs'

const SONG_FIELD: AnyFieldSpec = {
  key: 'song',
  label: 'Song',
  kind: 'asset',
  assetKind: 'song',
}

export function InspectorPanel() {
  const selected = useEditorState((state) =>
    findObject(state.card, state.selectedId),
  )
  return (
    <aside className="panel inspector">
      {selected ? <ObjectInspector object={selected} /> : <CardInspector />}
    </aside>
  )
}

function CardInspector() {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)

  return (
    <>
      <h2 className="panel-title">Card</h2>
      <section className="inspector-section">
        <CardIdInput cardId={card.id} />
        <ClipboardFieldRow
          label="Title"
          copy={() => card.title}
          pasteText={(title) => {
            store.setTitle(title)
            return true
          }}
        >
          <input
            value={card.title}
            onChange={(event) => store.setTitle(event.target.value)}
          />
        </ClipboardFieldRow>
        <PropertyFieldRow
          field={SONG_FIELD}
          value={card.song}
          defaultValue={null}
          onChange={(song) => store.setSong(song as string | null)}
        />
      </section>
      <MarkerSection />
      <CardQrSection cardId={card.id} />
      <EnvironmentSection />
    </>
  )
}

function CardIdInput({ cardId }: { cardId: string }) {
  const store = useEditorStore()
  const [draft, setDraft] = useState(cardId)
  const [renaming, setRenaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => setDraft(cardId), [cardId])

  const rename = async (newId: string) => {
    if (!isValidCardId(newId)) {
      setError('Lowercase letters, digits and dashes only')
      return
    }
    setRenaming(true)
    setError(null)
    try {
      await store.renameCard(newId)
    } catch (reason) {
      setError((reason as Error).message)
      setRenaming(false)
    }
  }

  const commit = () => {
    const newId = draft.trim()
    if (newId !== cardId) rename(newId)
  }

  const renameToPasted = (text: string) => {
    const newId = text.toLowerCase()
    if (!isValidCardId(newId)) return false
    setDraft(newId)
    if (newId !== cardId) rename(newId)
    return true
  }

  return (
    <ClipboardFieldRow
      label="Id"
      copy={() => cardId}
      pasteText={renameToPasted}
    >
      <input
        value={draft}
        disabled={renaming}
        title="Renames the card folder and marker files. Enter to apply."
        onChange={(event) => setDraft(event.target.value.toLowerCase())}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'Escape') {
            setDraft(cardId)
            setError(null)
          }
        }}
      />
      {error && <span className="error-text small">{error}</span>}
    </ClipboardFieldRow>
  )
}

function MarkerSection() {
  const store = useEditorStore()
  const cardId = useEditorState((state) => state.card.id)
  const marker = useEditorState((state) => state.marker)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const image = event.target.files?.[0]
    event.target.value = ''
    if (!image) return
    setUploading(true)
    setError(null)
    try {
      const details = await editorApi.uploadMarker(cardId, image)
      store.replaceMarker(details.marker)
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="inspector-section">
      <h3>Marker</h3>
      {marker ? (
        <img className="marker-preview" src={marker.thumbnailUrl} alt="" />
      ) : (
        <p className="muted">No marker yet. Card cannot be tracked.</p>
      )}
      <label className="button">
        {uploading ? 'Processing…' : marker ? 'Replace image' : 'Upload image'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          disabled={uploading}
          onChange={upload}
        />
      </label>
      <p className="muted small">
        Centered 3:4 crop, 4:3 for landscape images, at least 480×640 px. Detailed, high-contrast art
        tracks best.
      </p>
      {error && <p className="error-text">{error}</p>}
    </section>
  )
}

function ObjectInspector({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)
  const parentOptions = card.objects
    .filter(
      (other) =>
        other.id !== object.id && canReparent(card, object.id, other.id),
    )
    .map((other) => ({ value: other.id, label: other.name }))
  const reparentToPasted = (value: PropertyValue) => {
    const isValidParent =
      value === null ||
      parentOptions.some((option) => option.value === value)
    if (isValidParent) store.setParent(object.id, value as string | null)
    return isValidParent
  }

  return (
    <>
      <ObjectNameTitle object={object} />
      <section className="inspector-section">
        <ClipboardFieldRow
          label="Parent"
          copy={() => object.parentId}
          paste={reparentToPasted}
        >
          <Select
            value={object.parentId}
            options={parentOptions}
            noneLabel="(card root)"
            onChange={(parentId) => store.setParent(object.id, parentId)}
          />
        </ClipboardFieldRow>
      </section>
      <section className="inspector-section">
        <TransformSection object={object} />
      </section>
      {object.components.map((component) => (
        <ComponentSection
          key={component.type}
          object={object}
          component={component}
        />
      ))}
      <AddComponent object={object} />
    </>
  )
}

function ObjectNameTitle({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  const clipboard = usePropertyClipboard({
    copy: () => object.name,
    pasteText: (name) => {
      if (name) store.renameObject(object.id, name)
      return name.length > 0
    },
  })
  return (
    <h2 className="panel-title" {...clipboard}>
      <input
        className="object-name"
        value={object.name}
        onChange={(event) => store.renameObject(object.id, event.target.value)}
      />
    </h2>
  )
}

function ComponentSection({
  object,
  component,
}: {
  object: SceneObject
  component: Component
}) {
  const store = useEditorStore()
  const definition = definitionOf(component.type)
  const values = component as unknown as Record<string, unknown>
  const defaults = definition.create() as unknown as Record<string, unknown>
  const allFields = definition.fields as unknown as AnyFieldSpec[]
  return (
    <section className="inspector-section">
      <PropertySectionHeader
        title={definition.label}
        fields={allFields}
        values={values}
        onPaste={(patch) =>
          store.updateComponent(object.id, component.type, patch)
        }
        actions={
          <button
            className="icon-button"
            title="Remove component"
            onClick={() => store.removeComponent(object.id, component.type)}
          >
            ×
          </button>
        }
      />
      <PropertyFields
        fields={visibleFieldsOf(component, object)}
        values={values}
        defaults={defaults}
        ownerId={object.id}
        onChange={(key, value) =>
          store.setComponentField(object.id, component.type, key, value)
        }
      />
    </section>
  )
}

function EnvironmentSection() {
  const settings = useAppSettings()
  const saveError = useAppSettingsSaveError()
  if (!settings) return null
  const fields = environmentFields as unknown as AnyFieldSpec[]
  const values = settings.environment as unknown as Record<string, unknown>
  return (
    <section className="inspector-section">
      <PropertySectionHeader
        title="Environment"
        fields={fields}
        values={values}
        onPaste={(patch) => editEnvironment(patch)}
      />
      <p className="muted small">
        Sky, ambient light and reflections shared by all cards. Saved
        automatically.
      </p>
      <PropertyFields
        fields={fields}
        values={values}
        defaults={defaultEnvironment as unknown as Record<string, unknown>}
        onChange={(key, value) => editEnvironment({ [key]: value })}
      />
      {saveError && <p className="error-text">{saveError}</p>}
    </section>
  )
}

function AddComponent({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  const missingTypes = componentTypes.filter(
    (type) => !object.components.some((component) => component.type === type),
  )
  if (!missingTypes.length) return null
  return (
    <section className="inspector-section">
      <Select
        value={null}
        noneLabel="Add component…"
        options={missingTypes.map((type) => ({
          value: type,
          label: definitionOf(type).label,
        }))}
        onChange={(type) =>
          type && store.addComponent(object.id, type as ComponentType)
        }
      />
    </section>
  )
}
