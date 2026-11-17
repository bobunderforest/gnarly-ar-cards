import { createContext, useContext, useSyncExternalStore } from 'react'
import {
  addComponent,
  addObject,
  createModelObject,
  createSceneObject,
  findObject,
  removeComponent,
  removeObject,
  reparentObject,
  updateComponent,
  updateObject,
  type ObjectPreset,
} from '../../../../shared/card/document'
import type { AssetLibrary } from '../../../../shared/api/contract'
import { editorApi } from '../api-client'
import {
  emptyHistory,
  recordEdit,
  stepBack,
  stepForward,
  type CardHistory,
} from './card-history'
import { cardEditorHref, navigateTo } from '../routes'
import type {
  CardDetails,
  CardDocument,
  ComponentOfType,
  ComponentType,
  MarkerInfo,
  Transform,
  Vector3Tuple,
} from '../../../../shared/card/schema'
import type { AssetKind } from '../../../../config/content-layout'

export type GizmoMode = 'translate' | 'rotate' | 'scale'

export type EditorState = {
  card: CardDocument
  savedCard: CardDocument
  marker: MarkerInfo | null
  selectedId: string | null
  gizmoMode: GizmoMode
  assets: AssetLibrary
  draggedAssetKind: AssetKind | null
  contentDrawerOpen: boolean
  saving: boolean
  saveError: string | null
  history: CardHistory
}

type Listener = () => void

export const createEditorStore = (
  details: CardDetails,
  assets: AssetLibrary,
) => {
  let state: EditorState = {
    card: details.document,
    savedCard: details.document,
    marker: details.marker,
    selectedId: null,
    gizmoMode: 'translate',
    assets,
    draggedAssetKind: null,
    contentDrawerOpen: true,
    saving: false,
    saveError: null,
    history: emptyHistory,
  }
  const listeners = new Set<Listener>()

  const setState = (patch: Partial<EditorState>) => {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  }

  const commitCard = (
    card: CardDocument,
    mergeKey?: string,
    patch: Partial<EditorState> = {},
  ) => {
    if (card === state.card) return
    const history = recordEdit(state.history, state.card, mergeKey, Date.now())
    setState({ ...patch, card, history })
  }

  const editCard = (
    edit: (card: CardDocument) => CardDocument,
    mergeKey?: string,
  ) => commitCard(edit(state.card), mergeKey)

  const selectionStillIn = (card: CardDocument) =>
    findObject(card, state.selectedId) ? state.selectedId : null

  const travel = (step: typeof stepBack) => {
    const result = step(state.history, state.card)
    if (!result) return
    setState({
      card: result.card,
      history: result.history,
      selectedId: selectionStillIn(result.card),
    })
  }

  const save = async () => {
    const cardToSave = state.card
    if (state.saving || cardToSave === state.savedCard) return
    setState({ saving: true, saveError: null })
    try {
      await editorApi.saveCard(cardToSave)
      setState({ saving: false, savedCard: cardToSave })
      setState({ assets: await editorApi.listAssets() })
    } catch (reason) {
      setState({ saving: false, saveError: (reason as Error).message })
    }
  }

  const renameCard = async (newId: string) => {
    await save()
    if (hasUnsavedChanges(state))
      throw new Error('Save failed; card not renamed')
    const renamed = await editorApi.renameCard(state.card.id, newId)
    navigateTo(cardEditorHref(renamed.document.id))
  }

  return {
    getState: () => state,
    subscribe: (listener: Listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    select: (selectedId: string | null) => setState({ selectedId }),
    setGizmoMode: (gizmoMode: GizmoMode) => setState({ gizmoMode }),

    undo: () => travel(stepBack),
    redo: () => travel(stepForward),

    setTitle: (title: string) =>
      editCard((card) => ({ ...card, title }), 'title'),
    setSong: (song: string | null) => editCard((card) => ({ ...card, song })),

    setAssets: (assets: AssetLibrary) => setState({ assets }),
    setDraggedAssetKind: (draggedAssetKind: AssetKind | null) =>
      setState({ draggedAssetKind }),
    toggleContentDrawer: () =>
      setState({ contentDrawerOpen: !state.contentDrawerOpen }),
    addModelObject: (file: string, position?: Vector3Tuple) => {
      const object = createModelObject(file, null, position)
      commitCard(addObject(state.card, object), undefined, {
        selectedId: object.id,
      })
    },
    addObject: (preset: ObjectPreset) => {
      const object = createSceneObject(preset, null)
      commitCard(addObject(state.card, object), undefined, {
        selectedId: object.id,
      })
    },
    removeObject: (id: string) =>
      commitCard(removeObject(state.card, id), undefined, {
        selectedId: state.selectedId === id ? null : state.selectedId,
      }),
    renameObject: (id: string, name: string) =>
      editCard(
        (card) => updateObject(card, id, (o) => ({ ...o, name })),
        `name:${id}`,
      ),
    setParent: (id: string, parentId: string | null) =>
      editCard((card) => reparentObject(card, id, parentId)),
    setTransform: (id: string, transform: Transform) =>
      editCard(
        (card) => updateObject(card, id, (o) => ({ ...o, transform })),
        `transform:${id}`,
      ),

    addComponent: (id: string, type: ComponentType) =>
      editCard((card) => addComponent(card, id, type)),
    updateComponent: <T extends ComponentType>(
      id: string,
      type: T,
      patch: Partial<ComponentOfType<T>>,
    ) => editCard((card) => updateComponent(card, id, type, patch)),
    setComponentField: (
      id: string,
      type: ComponentType,
      key: string,
      value: unknown,
    ) =>
      editCard(
        (card) =>
          updateComponent(card, id, type, {
            [key]: value,
          } as Partial<ComponentOfType<ComponentType>>),
        `field:${id}:${type}:${key}`,
      ),
    removeComponent: (id: string, type: ComponentType) =>
      editCard((card) => removeComponent(card, id, type)),

    replaceMarker: (marker: MarkerInfo | null) => setState({ marker }),
    save,
    renameCard,
  }
}

export type EditorStore = ReturnType<typeof createEditorStore>

export const EditorStoreContext = createContext<EditorStore | null>(null)

export const useEditorStore = () => {
  const store = useContext(EditorStoreContext)
  if (!store) throw new Error('useEditorStore outside EditorStoreContext')
  return store
}

export const useEditorState = <T>(select: (state: EditorState) => T) => {
  const store = useEditorStore()
  return useSyncExternalStore(store.subscribe, () => select(store.getState()))
}

export const hasUnsavedChanges = (state: EditorState) =>
  state.card !== state.savedCard

export const canUndo = (state: EditorState) => state.history.past.length > 0

export const canRedo = (state: EditorState) => state.history.future.length > 0
