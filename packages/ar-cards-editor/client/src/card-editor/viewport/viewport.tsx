import { Suspense, useCallback, useRef, useState, type ReactNode } from 'react'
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
import {
  cardDefaults,
  componentOf,
  type MarkerInfo,
  type SceneObject,
  type Vector3Tuple,
  defaultEnvironment,
} from '@gnarlycode/ar-cards'
import {
  CardFoundProvider,
  CardObjects,
  type CardAssetUrls,
  Lighting,
  SingleCardRenderer,
} from '@gnarlycode/ar-cards/scene'
import { assetUrl } from '../../app/api-client'
import { useEditorState, useEditorStore } from '../state/editor-store'
import { TransformGizmo } from './transform-gizmo'
import { AimLine } from './aim-line'
import { useAppSettings } from '../../settings/app-settings-store'
import { ModelDropTarget } from './model-drop-target'

const CAMERA_START: Vector3Tuple = [1.1, 1.3, 1.7]
const FLAT_ON_GROUND: Vector3Tuple = [-Math.PI / 2, 0, 0]
const CARD_LONG_EDGE = 1
const BELOW_OBJECTS = -0.0005
const BEFORE_ALL_OBJECTS = -2
const AFTER_ALL_OBJECTS = 1
const AFTER_CARD_RENDER = 2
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

  const [mountedObjects, setMountedObjects] = useState<
    ReadonlyMap<string, Object3D>
  >(new Map())

  const trackMountedObject = useCallback(
    (objectId: string, object: Object3D | null) => {
      setMountedObjects((previous) => {
        const next = new Map(previous)
        if (object) next.set(objectId, object)
        else next.delete(objectId)
        return next
      })
    },
    [],
  )

  const selectedObject3D = selectedId
    ? mountedObjects.get(selectedId)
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
    <div className="size-full min-h-0 min-w-0">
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
        <CardFoundProvider isFound>
          <CardObjects
            card={card}
            assets={editorAssetUrls}
            loadModelsIndependently
            onObjectRef={trackMountedObject}
            onObjectClick={store.select}
            renderObjectExtras={(object) => <ObjectIcon object={object} />}
          />
        </CardFoundProvider>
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
        <SingleCardRenderer />
        <GizmoHelper
          alignment="bottom-right"
          margin={[64, 64]}
          renderPriority={AFTER_CARD_RENDER}
        >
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

function CardSurface({
  widthOverHeight,
  children,
}: {
  widthOverHeight: number
  children: ReactNode
}) {
  const planeSize = markerPlaneSize(widthOverHeight)
  return (
    <group rotation={FLAT_ON_GROUND} position={[0, BELOW_OBJECTS, 0]}>
      <mesh renderOrder={BEFORE_ALL_OBJECTS} receiveShadow>
        <planeGeometry args={planeSize} />
        {children}
      </mesh>
      <GridBlocker planeSize={planeSize} />
    </group>
  )
}

function GridBlocker({ planeSize }: { planeSize: [number, number] }) {
  return (
    <mesh renderOrder={AFTER_ALL_OBJECTS}>
      <planeGeometry args={planeSize} />
      <meshBasicMaterial colorWrite={false} />
    </mesh>
  )
}

function MarkerImage({ marker }: { marker: MarkerInfo }) {
  const texture = useTexture(marker.imageUrl, (loaded) => {
    loaded.colorSpace = SRGBColorSpace
  })
  return (
    <CardSurface widthOverHeight={marker.widthOverHeight}>
      <meshStandardMaterial map={texture} depthWrite={false} />
    </CardSurface>
  )
}

function MarkerPlaceholder() {
  return (
    <CardSurface widthOverHeight={cardDefaults.markerAspectWidthOverHeight}>
      <meshStandardMaterial color="#4a4e58" depthWrite={false} />
      <Edges color="#8a90a0" />
    </CardSurface>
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
