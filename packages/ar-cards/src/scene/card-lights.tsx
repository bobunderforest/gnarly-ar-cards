import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  PlaneGeometry,
  Vector3,
  type DirectionalLight,
  type Object3D,
  type PointLight,
} from 'three'
import type {
  LightComponent,
  ShadowCatcherComponent,
  ShadowComponent,
  Vector3Tuple,
} from '../card/schema.ts'
import { useSceneObjectRegistry } from './scene-object-registry.tsx'
import { shadowCatcherUserData } from './shadow-catcher-pass.ts'

const LOCAL_DOWN: Vector3Tuple = [0, -1, 0]

type AppliedShadowBox = { halfExtent: number; near: number; far: number }

const worldScale = new Vector3()

const cardUnitInWorld = (object: Object3D) => object.getWorldScale(worldScale).x

const resizeShadowMap = (
  light: PointLight | DirectionalLight,
  mapSize: number,
) => {
  light.shadow.mapSize.set(mapSize, mapSize)
  light.shadow.map?.dispose()
  light.shadow.map = null
}

const scalePointLight = (
  pointLight: PointLight,
  light: LightComponent,
  shadow: ShadowComponent | undefined,
) => {
  const scale = cardUnitInWorld(pointLight)
  pointLight.distance = light.distance * scale
  pointLight.intensity = light.intensity * scale ** light.decay
  if (!shadow?.castShadow) return
  const shadowCamera = pointLight.shadow.camera
  const near = shadow.near * scale
  const far = shadow.far * scale
  if (shadowCamera.near === near && shadowCamera.far === far) return
  shadowCamera.near = near
  shadowCamera.far = far
  shadowCamera.updateProjectionMatrix()
}

const aimDirectionalLight = (
  directional: DirectionalLight,
  aimTarget: Object3D,
) => {
  if (directional.target !== aimTarget) directional.target = aimTarget
}

const fitDirectionalShadowBox = (
  directional: DirectionalLight,
  box: AppliedShadowBox,
) => {
  const camera = directional.shadow.camera
  camera.left = -box.halfExtent
  camera.right = box.halfExtent
  camera.top = box.halfExtent
  camera.bottom = -box.halfExtent
  camera.near = box.near
  camera.far = box.far
  camera.updateProjectionMatrix()
}

const useShadowMapSize = (
  light: PointLight | DirectionalLight | null,
  shadow?: ShadowComponent,
) => {
  const mapSize = shadow?.mapSize
  useEffect(() => {
    if (!light?.shadow || !mapSize) return
    resizeShadowMap(light, mapSize)
  }, [light, mapSize])
}

const shadowProps = (shadow?: ShadowComponent) => ({
  castShadow: shadow?.castShadow ?? false,
  'shadow-bias': shadow?.bias ?? 0,
  'shadow-normalBias': shadow?.normalBias ?? 0,
  'shadow-radius': shadow?.softness ?? 1,
})

type LightViewProps = {
  light: LightComponent
  shadow?: ShadowComponent
}

export function LightView(props: LightViewProps) {
  return props.light.kind === 'point' ? (
    <PointLightView {...props} />
  ) : (
    <DirectionalLightView {...props} />
  )
}

function PointLightView({ light, shadow }: LightViewProps) {
  const [pointLight, setPointLight] = useState<PointLight | null>(null)
  useShadowMapSize(pointLight, shadow)

  useFrame(() => {
    if (pointLight) scalePointLight(pointLight, light, shadow)
  })

  return (
    <pointLight
      ref={setPointLight}
      color={light.color}
      decay={light.decay}
      {...shadowProps(shadow)}
    />
  )
}

const sameBox = (a: AppliedShadowBox | null, b: AppliedShadowBox) =>
  a?.halfExtent === b.halfExtent && a.near === b.near && a.far === b.far

function DirectionalLightView({ light, shadow }: LightViewProps) {
  const registry = useSceneObjectRegistry()
  const [ownRotationAim, setOwnRotationAim] = useState<Object3D | null>(null)
  const [directional, setDirectional] = useState<DirectionalLight | null>(null)
  const appliedBox = useRef<AppliedShadowBox | null>(null)
  useShadowMapSize(directional, shadow)

  useFrame(() => {
    if (!directional || !ownRotationAim) return
    aimDirectionalLight(
      directional,
      registry.find(light.aimTargetId) ?? ownRotationAim,
    )

    if (!shadow?.castShadow) return
    const scale = cardUnitInWorld(directional)
    const box = {
      halfExtent: shadow.coverage * scale,
      near: shadow.near * scale,
      far: shadow.far * scale,
    }
    if (sameBox(appliedBox.current, box)) return
    appliedBox.current = box
    fitDirectionalShadowBox(directional, box)
  })

  return (
    <>
      <object3D ref={setOwnRotationAim} position={LOCAL_DOWN} />
      <directionalLight
        ref={setDirectional}
        color={light.color}
        intensity={light.intensity}
        {...shadowProps(shadow)}
      />
    </>
  )
}

const horizontalPlane = (size: number) =>
  new PlaneGeometry(size, size).rotateX(-Math.PI / 2)

export function ShadowCatcherView({
  catcher,
}: {
  catcher: ShadowCatcherComponent
}) {
  const geometry = useMemo(() => horizontalPlane(catcher.size), [catcher.size])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} userData={shadowCatcherUserData} receiveShadow>
      <shadowMaterial opacity={catcher.opacity} depthWrite={false} />
    </mesh>
  )
}
