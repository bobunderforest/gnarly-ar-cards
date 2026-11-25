import { useState } from 'react'
import {
  componentTypes,
  definitionOf,
  visibleFieldsOf,
  type AnyFieldSpec,
  canReparent,
  findObject,
  isValidCardId,
  type Component,
  type ComponentType,
  type SceneObject,
  defaultEnvironment,
  environmentFields,
} from '@gnarlycode/ar-cards'
import { CardQrSection } from './card-qr-section'
import { editorApi } from '../../app/api-client'
import { useEditorState, useEditorStore } from '../state/editor-store'
import { TransformSection } from './transform-section'
import {
  PropertyFieldRow,
  PropertyFields,
  PropertySectionHeader,
} from './property-fields'
import {
  ClipboardFieldRow,
  CommitInput,
  FileButton,
  IconButton,
  InspectorSection,
  PanelTitle,
  SectionHeading,
  Select,
  usePropertyClipboard,
  type PropertyValue,
} from '@gnarlycode/editor-ui'
import {
  editEnvironment,
  useAppSettings,
  useAppSettingsSaveError,
} from '../../settings/app-settings-store'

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
    <aside className="h-full overflow-y-auto bg-panel p-8">
      {selected ? <ObjectInspector object={selected} /> : <CardInspector />}
    </aside>
  )
}

function CardInspector() {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)

  return (
    <>
      <PanelTitle>Card</PanelTitle>
      <InspectorSection>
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
      </InspectorSection>
      <MarkerSection />
      <CardQrSection cardId={card.id} />
      <EnvironmentSection />
    </>
  )
}

function CardIdInput({ cardId }: { cardId: string }) {
  const store = useEditorStore()
  const [renaming, setRenaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  const renameToPasted = (text: string) => {
    const newId = text.toLowerCase()
    if (!isValidCardId(newId)) return false
    if (newId !== cardId) rename(newId)
    return true
  }

  return (
    <ClipboardFieldRow
      label="Id"
      copy={() => cardId}
      pasteText={renameToPasted}
    >
      <CommitInput
        value={cardId}
        disabled={renaming}
        title="Renames the card folder and marker files. Enter to apply."
        normalize={(text) => text.toLowerCase()}
        onCommit={rename}
        onCancel={() => setError(null)}
      />
      {error && <span className="text-caption text-danger">{error}</span>}
    </ClipboardFieldRow>
  )
}

function MarkerSection() {
  const store = useEditorStore()
  const cardId = useEditorState((state) => state.card.id)
  const marker = useEditorState((state) => state.marker)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async ([image]: File[]) => {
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
    <InspectorSection>
      <SectionHeading>Marker</SectionHeading>
      {marker ? (
        <img
          className="mb-8 block max-h-200 max-w-full rounded-md"
          src={marker.thumbnailUrl}
          alt=""
        />
      ) : (
        <p className="text-muted">No marker yet. Card cannot be tracked.</p>
      )}
      <FileButton
        accept="image/png,image/jpeg,image/webp"
        disabled={uploading}
        onFiles={upload}
      >
        {uploading ? 'Processing…' : marker ? 'Replace image' : 'Upload image'}
      </FileButton>
      <p className="text-caption text-muted">
        Centered 3:4 crop, 4:3 for landscape images, at least 480×640 px.
        Detailed, high-contrast art tracks best.
      </p>
      {error && <p className="text-danger">{error}</p>}
    </InspectorSection>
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
      value === null || parentOptions.some((option) => option.value === value)
    if (isValidParent) store.setParent(object.id, value as string | null)
    return isValidParent
  }

  return (
    <>
      <ObjectNameTitle object={object} />
      <InspectorSection>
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
      </InspectorSection>
      <InspectorSection>
        <TransformSection object={object} />
      </InspectorSection>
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
    <PanelTitle {...clipboard}>
      <input
        className="text-body tracking-normal normal-case"
        value={object.name}
        onChange={(event) => store.renameObject(object.id, event.target.value)}
      />
    </PanelTitle>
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
    <InspectorSection>
      <PropertySectionHeader
        title={definition.label}
        fields={allFields}
        values={values}
        onPaste={(patch) =>
          store.updateComponent(object.id, component.type, patch)
        }
        actions={
          <IconButton
            title="Remove component"
            onClick={() => store.removeComponent(object.id, component.type)}
          >
            ×
          </IconButton>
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
    </InspectorSection>
  )
}

function EnvironmentSection() {
  const settings = useAppSettings()
  const saveError = useAppSettingsSaveError()
  if (!settings) return null
  const fields = environmentFields as unknown as AnyFieldSpec[]
  const values = settings.environment as unknown as Record<string, unknown>
  return (
    <InspectorSection>
      <PropertySectionHeader
        title="Environment"
        fields={fields}
        values={values}
        onPaste={(patch) => editEnvironment(patch)}
      />
      <p className="text-caption text-muted">
        Sky, ambient light and reflections shared by all cards. Saved
        automatically.
      </p>
      <PropertyFields
        fields={fields}
        values={values}
        defaults={defaultEnvironment as unknown as Record<string, unknown>}
        onChange={(key, value) => editEnvironment({ [key]: value })}
      />
      {saveError && <p className="text-danger">{saveError}</p>}
    </InspectorSection>
  )
}

function AddComponent({ object }: { object: SceneObject }) {
  const store = useEditorStore()
  const missingTypes = componentTypes.filter(
    (type) => !object.components.some((component) => component.type === type),
  )
  if (!missingTypes.length) return null
  return (
    <InspectorSection>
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
    </InspectorSection>
  )
}
