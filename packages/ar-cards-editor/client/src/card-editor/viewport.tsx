import { Suspense, useCallback, useReducer, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  Edges,
  GizmoHelper,
  GizmoViewport,
  Grid,
  Line,
  OrbitControls,
  useTexture,
} from '@react-three/drei'
import { MathUtils, SRGBColorSpace, type Object3D } from 'three'
import { cardDefaults } from '../../../../config/card-defaults'
import { componentOf } from '../../../../shared/card/document'
import type {
  MarkerInfo,
  SceneObject,
  Vector3Tuple,
} from '../../../../shared/card/schema'
import {
  CardObjects,
  type CardAssetUrls,
} from '../../../../src/scene/card-scene'
import { Lighting } from '../../../../src/scene/lighting'
import { assetUrl } from '../api-client'
import { useEditorState, useEditorStore } from './editor-store'
import { TransformGizmo } from './transform-gizmo'
import { AimLine } from './aim-line'
import { useAppSettings } from '../settings/app-settings-store'
import { defaultEnvironment } from '../../../../shared/settings/environment'
import { ModelDropTarget } from './model-drop-target'

const CAMERA_START: Vector3Tuple = [1.1, 1.3, 1.7]
const FLAT_ON_GROUND: Vector3Tuple = [-Math.PI / 2, 0, 0]
const CARD_LONG_EDGE = 1
const BELOW_OBJECTS = -0.0005
const TRANSFORM_DECIMALS = 4
const ICON_RADIUS = 0.035
const DIRECTIONAL_ARROW: Vector3Tuple[] = [
  [0, 0, 0],
  [0, -0.25, 0],
]

const editorAssetUrls: CardAssetUrls = {
  modelUrl: (file) => assetUrl('model', file),
}

const rounded = (value: number) => Number(value.toFixed(TRANSFORM_DECIMALS))

const roundedTuple = (x: number, y: number, z: number): Vector3Tuple => [
  rounded(x),
  rounded(y),
  rounded(z),
]

export function Viewport() {
  const store = useEditorStore()
  const card = useEditorState((state) => state.card)
  const marker = useEditorState((state) => state.marker)
  const selectedId = useEditorState((state) => state.selectedId)
  const gizmoMode = useEditorState((state) => state.gizmoMode)
  const environment = useAppSettings()?.environment ?? defaultEnvironment

  const mountedObjects = useRef(new Map<string, Object3D>())
  const [, refreshAfterMount] = useReducer((count: number) => count + 1, 0)

  const trackMountedObject = useCallback(
    (objectId: string, object: Object3D | null) => {
      if (object) mountedObjects.current.set(objectId, object)
      else mountedObjects.current.delete(objectId)
      refreshAfterMount()
    },
    [],
  )

  const selectedObject3D = selectedId
    ? mountedObjects.current.get(selectedId)
    : undefined

  const gizmoHandlePressed = useRef(false)

  const deselectUnlessGizmoPressed = () => {
    if (!gizmoHandlePressed.current) store.select(null)
  }

  const writeGizmoTransform = () => {
    if (!selectedId || !selectedObject3D) return
    const { position, rotation, scale } = selectedObject3D
    store.setTransform(selectedId, {
      position: roundedTuple(position.x, position.y, position.z),
      rotationDegrees: roundedTuple(
        MathUtils.radToDeg(rotation.x),
        MathUtils.radToDeg(rotation.y),
        MathUtils.radToDeg(rotation.z),
      ),
      scale: roundedTuple(scale.x, scale.y, scale.z),
    })
  }

  return (
    <div className="viewport">
      <Canvas
        shadows="percentage"
        camera={{ position: CAMERA_START, fov: 45, near: 0.01, far: 100 }}
        onPointerMissed={deselectUnlessGizmoPressed}
      >
        <color attach="background" args={['#202227']} />
        <Lighting environment={environment} />
        <Grid
          infiniteGrid
          cellSize={0.05}
          sectionSize={0.25}
          cellColor="#3a3d45"
          sectionColor="#565b66"
          fadeDistance={8}
          position={[0, BELOW_OBJECTS * 2, 0]}
        />
        <Suspense fallback={<MarkerPlaceholder />}>
          <MarkerPlane marker={marker} />
        </Suspense>
        <CardObjects
          card={card}
          assets={editorAssetUrls}
          loadModelsIndependently
          onObjectRef={trackMountedObject}
          onObjectClick={store.select}
          renderObjectExtras={(object) => <ObjectIcon object={object} />}
        />
        {selectedObject3D && (
          <TransformGizmo
            object={selectedObject3D}
            mode={gizmoMode}
            size={0.8}
            handleUnderPointer={gizmoHandlePressed}
            onObjectChange={writeGizmoTransform}
          />
        )}
        <ModelDropTarget />
        <OrbitControls makeDefault />
        <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
          <GizmoViewport />
        </GizmoHelper>
      </Canvas>
    </div>
  )
}

const markerPlaneSize = (widthOverHeight: number): [number, number] => [
  CARD_LONG_EDGE * Math.min(widthOverHeight, 1),
  CARD_LONG_EDGE / Math.max(widthOverHeight, 1),
]

function MarkerPlane({ marker }: { marker: MarkerInfo | null }) {
  if (!marker) return <MarkerPlaceholder />
  return <MarkerImage marker={marker} />
}

function MarkerImage({ marker }: { marker: MarkerInfo }) {
  const texture = useTexture(marker.imageUrl, (loaded) => {
    loaded.colorSpace = SRGBColorSpace
  })
  return (
    <mesh
      rotation={FLAT_ON_GROUND}
      position={[0, BELOW_OBJECTS, 0]}
      receiveShadow
    >
      <planeGeometry args={markerPlaneSize(marker.widthOverHeight)} />
      <meshStandardMaterial map={texture} />
    </mesh>
  )
}

function MarkerPlaceholder() {
  return (
    <mesh
      rotation={FLAT_ON_GROUND}
      position={[0, BELOW_OBJECTS, 0]}
      receiveShadow
    >
      <planeGeometry
        args={markerPlaneSize(cardDefaults.markerAspectWidthOverHeight)}
      />
      <meshStandardMaterial color="#4a4e58" />
      <Edges color="#8a90a0" />
    </mesh>
  )
}

const catcherOutline = (size: number): Vector3Tuple[] => {
  const half = size / 2
  const y = 0
  return [
    [-half, y, -half],
    [half, y, -half],
    [half, y, half],
    [-half, y, half],
    [-half, y, -half],
  ]
}

function ObjectIcon({ object }: { object: SceneObject }) {
  const light = componentOf(object, 'light')
  const model = componentOf(object, 'model')
  const catcher = componentOf(object, 'shadowCatcher')

  if (catcher)
    return (
      <Line
        points={catcherOutline(catcher.size)}
        color="#8a90a0"
        lineWidth={1}
        dashed
        dashSize={0.04}
        gapSize={0.03}
      />
    )

  if (light)
    return (
      <>
        <mesh>
          <sphereGeometry args={[ICON_RADIUS, 16, 12]} />
          <meshBasicMaterial color={light.color} wireframe />
        </mesh>
        {light.kind === 'directional' &&
          (light.aimTargetId ? (
            <AimLine targetId={light.aimTargetId} color={light.color} />
          ) : (
            <Line
              points={DIRECTIONAL_ARROW}
              color={light.color}
              lineWidth={2}
            />
          ))}
      </>
    )

  if (model?.file) return null

  return (
    <mesh>
      <octahedronGeometry args={[ICON_RADIUS]} />
      <meshBasicMaterial color="#9aa4b8" wireframe />
    </mesh>
  )
}
