import { Suspense, useCallback, useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { MathUtils, type Object3D } from 'three'
import { childrenOf, componentOf } from '../card/document.ts'
import type {
  CardDocument,
  Component,
  ModelComponent,
  SceneObject,
  ShadowComponent,
  Vector3Tuple,
} from '../card/schema.ts'
import { Model } from './model.tsx'
import { ObjectMovers } from './object-movers.tsx'
import { LightView, ShadowCatcherView } from './card-lights.tsx'
import {
  SceneObjectRegistry,
  SceneObjectRegistryContext,
} from './scene-object-registry.tsx'

export type CardAssetUrls = {
  modelUrl: (file: string) => string | null
}

export type CardSceneProps = {
  card: CardDocument
  assets: CardAssetUrls
  loadModelsIndependently?: boolean
  onObjectRef?: (objectId: string, object: Object3D | null) => void
  onObjectClick?: (objectId: string) => void
  renderObjectExtras?: (object: SceneObject) => ReactNode
}

const Y_UP_TO_CARD_SURFACE: Vector3Tuple = [Math.PI / 2, 0, 0]
const CLICK_MAX_POINTER_TRAVEL_PX = 4

const toRadians = (degrees: Vector3Tuple) =>
  degrees.map(MathUtils.degToRad) as Vector3Tuple

export function CardScene(props: CardSceneProps) {
  return (
    <group rotation={Y_UP_TO_CARD_SURFACE}>
      <CardObjects {...props} />
    </group>
  )
}

export function CardObjects(props: CardSceneProps) {
  const [registry] = useState(() => new SceneObjectRegistry())
  const registerCardCenter = useCallback(
    (group: Object3D | null) => registry.registerCardCenter(group),
    [registry],
  )
  return (
    <SceneObjectRegistryContext.Provider value={registry}>
      <group ref={registerCardCenter}>
        {childrenOf(props.card, null).map((object) => (
          <SceneNode key={object.id} object={object} scene={props} />
        ))}
      </group>
    </SceneObjectRegistryContext.Provider>
  )
}

type SceneNodeProps = {
  object: SceneObject
  scene: CardSceneProps
}

function SceneNode({ object, scene }: SceneNodeProps) {
  const { id, transform } = object
  const { onObjectRef, onObjectClick } = scene

  const registerObject = useCallback(
    (group: Object3D | null) => {
      onObjectRef?.(id, group)
    },
    [id, onObjectRef],
  )

  const selectOnClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta <= CLICK_MAX_POINTER_TRAVEL_PX) onObjectClick?.(id)
  }

  return (
    <group
      ref={registerObject}
      position={transform.position}
      rotation={toRadians(transform.rotationDegrees)}
      scale={transform.scale}
      onClick={onObjectClick ? selectOnClick : undefined}
    >
      <ObjectMovers object={object}>
        {object.components.map((component) => (
          <ComponentView
            key={component.type}
            component={component}
            object={object}
            scene={scene}
          />
        ))}
        {scene.renderObjectExtras?.(object)}
        {childrenOf(scene.card, id).map((child) => (
          <SceneNode key={child.id} object={child} scene={scene} />
        ))}
      </ObjectMovers>
    </group>
  )
}

function ComponentView({
  component,
  object,
  scene,
}: {
  component: Component
  object: SceneObject
  scene: CardSceneProps
}) {
  const shadow = componentOf(object, 'shadow')
  switch (component.type) {
    case 'model':
      return <ModelView model={component} shadow={shadow} scene={scene} />
    case 'light':
      return <LightView light={component} shadow={shadow} />
    case 'shadowCatcher':
      return component.enabled ? (
        <ShadowCatcherView catcher={component} />
      ) : null
    case 'rotationMover':
    case 'linearMover':
    case 'shadow':
      return null
  }
}

function ModelView({
  model,
  shadow,
  scene,
}: {
  model: ModelComponent
  shadow?: ShadowComponent
  scene: CardSceneProps
}) {
  const url = model.file ? scene.assets.modelUrl(model.file) : null
  if (!url) return null
  const view = (
    <Model
      url={url}
      largestDimension={model.largestDimension}
      insideOnly={model.insideOnly}
      castShadow={shadow?.castShadow ?? false}
      castOnCatcher={shadow?.castOnCatcher ?? true}
      receiveShadow={shadow?.receiveShadow ?? false}
    />
  )
  return scene.loadModelsIndependently ? (
    <Suspense fallback={null}>{view}</Suspense>
  ) : (
    view
  )
}
