import type { AssetKind } from '../config/content-layout.ts'
import { cardDefaults } from '../config/card-defaults.ts'
import {
  createTransform,
  definitionOf,
  type AnyFieldSpec,
} from './components.ts'
import {
  CARD_CENTER_TARGET,
  CARD_DOCUMENT_VERSION,
  type CardDocument,
  type Component,
  type ComponentOfType,
  type ComponentType,
  type SceneObject,
  type Transform,
  type Vector3Tuple,
} from './schema.ts'
import { baseNameOf } from './content-paths.ts'

const CARD_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/
const CARD_NUMBER_PATTERN = /^card-(\d+)$/

export const isValidCardId = (id: string) => CARD_ID_PATTERN.test(id)

export const cardNumberOf = (id: string) => {
  const match = id.match(CARD_NUMBER_PATTERN)
  return match ? Number(match[1]) : null
}

export const suggestNextCardId = (existingIds: string[]) => {
  const highestNumber = Math.max(
    0,
    ...existingIds.map((id) => cardNumberOf(id) ?? 0),
  )
  return `card-${highestNumber + 1}`
}

export const compareCardIds = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true })

const createObjectId = () => crypto.randomUUID().slice(0, 8)

export type ObjectPreset = 'empty' | 'model' | 'light' | 'shadowCatcher'

const presetNames: Record<ObjectPreset, string> = {
  empty: 'Empty',
  model: 'Model',
  light: 'Light',
  shadowCatcher: cardDefaults.shadowCatcher.name,
}

const presetComponents: Record<ObjectPreset, ComponentType[]> = {
  empty: [],
  model: ['model', 'shadow'],
  light: ['light'],
  shadowCatcher: ['shadowCatcher'],
}

const presetTransforms: Partial<Record<ObjectPreset, Partial<Transform>>> = {
  light: { position: [0, 0.6, 0.3] },
  shadowCatcher: { position: [...cardDefaults.shadowCatcher.position] },
}

export const createSceneObject = (
  preset: ObjectPreset,
  parentId: string | null,
): SceneObject => ({
  id: createObjectId(),
  name: presetNames[preset],
  parentId,
  transform: createTransform(presetTransforms[preset]),
  components: presetComponents[preset].map((type) =>
    definitionOf(type).create(),
  ),
})

export const createSunObject = (): SceneObject => {
  const { name, color, intensity, position, rotationDegrees } = cardDefaults.sun
  const light = definitionOf('light').create()
  return {
    id: createObjectId(),
    name,
    parentId: null,
    transform: createTransform({
      position: [...position],
      rotationDegrees: [...rotationDegrees],
    }),
    components: [
      {
        ...light,
        kind: 'directional',
        color,
        intensity,
        aimTargetId: CARD_CENTER_TARGET,
      },
      definitionOf('shadow').create(),
    ],
  }
}

export const createShadowCatcherObject = () =>
  createSceneObject('shadowCatcher', null)

export const createCardDocument = (id: string, title = id): CardDocument => ({
  version: CARD_DOCUMENT_VERSION,
  id,
  title,
  song: null,
  objects: [createSunObject(), createShadowCatcherObject()],
})

export const createModelObject = (
  file: string,
  parentId: string | null,
  position: Vector3Tuple = [0, 0, 0],
): SceneObject => {
  const object = createSceneObject('model', parentId)
  return {
    ...object,
    name: baseNameOf(file),
    transform: { ...object.transform, position },
    components: object.components.map((component) =>
      component.type === 'model' ? { ...component, file } : component,
    ),
  }
}

export const findObject = (card: CardDocument, id: string | null) =>
  card.objects.find((object) => object.id === id) ?? null

export const childrenOf = (card: CardDocument, parentId: string | null) =>
  card.objects.filter((object) => object.parentId === parentId)

export const descendantIdsOf = (card: CardDocument, id: string) => {
  const found = new Set<string>()
  const visit = (parentId: string) => {
    for (const child of childrenOf(card, parentId)) {
      found.add(child.id)
      visit(child.id)
    }
  }
  visit(id)
  return found
}

export const componentOf = <T extends ComponentType>(
  object: SceneObject,
  type: T,
) =>
  object.components.find(
    (component): component is ComponentOfType<T> => component.type === type,
  )

export const addObject = (card: CardDocument, object: SceneObject) => ({
  ...card,
  objects: [...card.objects, object],
})

const withoutAimAt = (object: SceneObject, removed: Set<string>) => ({
  ...object,
  components: object.components.map((component) =>
    component.type === 'light' &&
    component.aimTargetId !== null &&
    removed.has(component.aimTargetId)
      ? { ...component, aimTargetId: null }
      : component,
  ),
})

export const removeObject = (card: CardDocument, id: string): CardDocument => {
  const removed = descendantIdsOf(card, id).add(id)
  return {
    ...card,
    objects: card.objects
      .filter((object) => !removed.has(object.id))
      .map((object) => withoutAimAt(object, removed)),
  }
}

export const updateObject = (
  card: CardDocument,
  id: string,
  update: (object: SceneObject) => SceneObject,
): CardDocument => ({
  ...card,
  objects: card.objects.map((object) =>
    object.id === id ? update(object) : object,
  ),
})

export const canReparent = (
  card: CardDocument,
  id: string,
  parentId: string | null,
) =>
  parentId === null ||
  (parentId !== id && !descendantIdsOf(card, id).has(parentId))

export const reparentObject = (
  card: CardDocument,
  id: string,
  parentId: string | null,
) =>
  canReparent(card, id, parentId)
    ? updateObject(card, id, (object) => ({ ...object, parentId }))
    : card

export const addComponent = (
  card: CardDocument,
  id: string,
  type: ComponentType,
) =>
  updateObject(card, id, (object) =>
    componentOf(object, type)
      ? object
      : {
          ...object,
          components: [...object.components, definitionOf(type).create()],
        },
  )

export const updateComponent = <T extends ComponentType>(
  card: CardDocument,
  id: string,
  type: T,
  patch: Partial<ComponentOfType<T>>,
) =>
  updateObject(card, id, (object) => ({
    ...object,
    components: object.components.map((component) =>
      component.type === type ? { ...component, ...patch } : component,
    ),
  }))

export const removeComponent = (
  card: CardDocument,
  id: string,
  type: ComponentType,
) =>
  updateObject(card, id, (object) => ({
    ...object,
    components: object.components.filter(
      (component) => component.type !== type,
    ),
  }))

export type AssetReference = { kind: AssetKind; file: string }

const assetFieldsOf = (component: Component) =>
  (definitionOf(component.type).fields as unknown as AnyFieldSpec[]).flatMap(
    (field) => (field.kind === 'asset' ? [field] : []),
  )

export const referencedAssets = (card: CardDocument): AssetReference[] => {
  const references: AssetReference[] = card.song
    ? [{ kind: 'song', file: card.song }]
    : []
  for (const object of card.objects)
    for (const component of object.components) {
      const values = component as unknown as Record<string, unknown>
      for (const field of assetFieldsOf(component)) {
        const file = values[field.key]
        if (typeof file === 'string')
          references.push({ kind: field.assetKind, file })
      }
    }
  return references
}

export const modelFilesOf = (card: CardDocument) => [
  ...new Set(
    referencedAssets(card).flatMap((reference) =>
      reference.kind === 'model' ? [reference.file] : [],
    ),
  ),
]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isVector3 = (value: unknown) =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((n) => typeof n === 'number' && Number.isFinite(n))

const isSceneObject = (value: unknown) =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  (value.parentId === null || typeof value.parentId === 'string') &&
  isRecord(value.transform) &&
  isVector3(value.transform.position) &&
  isVector3(value.transform.rotationDegrees) &&
  isVector3(value.transform.scale) &&
  Array.isArray(value.components) &&
  value.components.every(
    (component) => isRecord(component) && typeof component.type === 'string',
  )

type LegacyObject = Record<string, unknown> & {
  components: Record<string, unknown>[]
}

const isDirectionalLight = (component: Record<string, unknown>) =>
  component.type === 'light' && component.kind === 'directional'

const withoutLegacyLightShadowFlag = (component: Record<string, unknown>) =>
  component.type === 'light'
    ? Object.fromEntries(
        Object.entries(component).filter(([key]) => key !== 'castShadow'),
      )
    : component

const moveShadowsIntoComponents = (card: Record<string, unknown>) => {
  const objects = card.objects as LegacyObject[]
  let sunFound = false
  const migrated = objects.map((object) => {
    const isFirstSun = !sunFound && object.components.some(isDirectionalLight)
    if (isFirstSun) sunFound = true
    const hadModel = object.components.some((c) => c.type === 'model')
    const lightCastShadow = object.components.some(
      (c) => c.type === 'light' && c.castShadow === true,
    )
    const components = object.components.map(withoutLegacyLightShadowFlag)
    const castsShadow = hadModel || isFirstSun || lightCastShadow
    return castsShadow
      ? {
          ...object,
          components: [...components, definitionOf('shadow').create()],
        }
      : { ...object, components }
  })
  return {
    ...card,
    version: 2,
    objects: [...migrated, createShadowCatcherObject()],
  }
}

const isShadowCatcher = (object: LegacyObject) =>
  object.components.some((component) => component.type === 'shadowCatcher')

const liftedToCatcherDefault = (object: LegacyObject) => {
  const transform = object.transform as Transform
  const isOnCardSurface = transform.position[1] === 0
  return isOnCardSurface
    ? {
        ...object,
        transform: {
          ...transform,
          position: [...cardDefaults.shadowCatcher.position],
        },
      }
    : object
}

const makeSunAimAndConstantsEditable = (card: Record<string, unknown>) => {
  const objects = card.objects as LegacyObject[]
  let sunFound = false
  const migrated = objects.map((object) => {
    const isFirstSun = !sunFound && object.components.some(isDirectionalLight)
    if (isFirstSun) sunFound = true
    const components = object.components.map((component) => {
      if (component.type === 'light')
        return {
          ...definitionOf('light').create(),
          ...component,
          aimTargetId: isFirstSun ? CARD_CENTER_TARGET : null,
        }
      if (component.type === 'shadow')
        return { ...definitionOf('shadow').create(), ...component }
      return component
    })
    const withComponents = { ...object, components }
    return isShadowCatcher(withComponents)
      ? liftedToCatcherDefault(withComponents)
      : withComponents
  })
  return { ...card, version: 3, objects: migrated }
}

const addInsideOnlyToModels = (card: Record<string, unknown>) => {
  const objects = card.objects as LegacyObject[]
  return {
    ...card,
    version: 4,
    objects: objects.map((object) => ({
      ...object,
      components: object.components.map((component) =>
        component.type === 'model'
          ? { ...component, insideOnly: false }
          : component,
      ),
    })),
  }
}

const withCatcherOption = (component: Record<string, unknown>) => {
  if (component.type === 'shadow') return { castOnCatcher: true, ...component }
  if (component.type === 'shadowCatcher') return { enabled: true, ...component }
  return component
}

const addCatcherOptions = (card: Record<string, unknown>) => {
  const objects = card.objects as LegacyObject[]
  return {
    ...card,
    version: 5,
    objects: objects.map((object) => ({
      ...object,
      components: object.components.map(withCatcherOption),
    })),
  }
}

const migrations: Record<
  number,
  (card: Record<string, unknown>) => Record<string, unknown>
> = {
  1: moveShadowsIntoComponents,
  2: makeSunAimAndConstantsEditable,
  3: addInsideOnlyToModels,
  4: addCatcherOptions,
}

const migrateToCurrentVersion = (card: Record<string, unknown>) => {
  let current = card
  while (
    typeof current.version === 'number' &&
    current.version < CARD_DOCUMENT_VERSION &&
    migrations[current.version]
  )
    current = migrations[current.version]!(current)
  return current
}

export const parseCardDocument = (
  stored: unknown,
  expectedId: string,
): CardDocument => {
  const problems: string[] = []
  if (!isRecord(stored)) throw new Error('Card document must be an object')
  const value = migrateToCurrentVersion(stored)
  if (value.version !== CARD_DOCUMENT_VERSION)
    problems.push(`version must be ${CARD_DOCUMENT_VERSION}`)
  if (value.id !== expectedId) problems.push(`id must be "${expectedId}"`)
  if (typeof value.title !== 'string') problems.push('title must be a string')
  if (value.song !== null && typeof value.song !== 'string')
    problems.push('song must be a file name or null')
  if (!Array.isArray(value.objects) || !value.objects.every(isSceneObject))
    problems.push('objects are malformed')
  if (problems.length)
    throw new Error(`Invalid card document: ${problems.join(', ')}`)
  return value as CardDocument
}
