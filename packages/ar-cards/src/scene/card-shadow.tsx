import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type DirectionalLight, type Object3D } from 'three'
import { useImageTarget } from '../xr8/image-target'

const LIGHT_POSITION: [number, number, number] = [0.5, -1, 2]
const SHADOW_HALF_EXTENT = 1
const SHADOW_FAR = 15
const CATCHER_SIZE = 2
const LIFT_ABOVE_CARD = 0.001
const SHADOW_OPACITY = 0.3
const SHADOW_ONLY_INTENSITY = 0.001

const cardWorldScale = new Vector3()

export function CardShadow() {
  const { isFound } = useImageTarget()
  const [light, setLight] = useState<DirectionalLight | null>(null)
  const target = useRef<Object3D>(null)
  const appliedScale = useRef(0)

  useEffect(() => {
    appliedScale.current = 0
    if (light && target.current) light.target = target.current
  }, [light])

  useFrame(() => {
    if (!light || !target.current) return
    const scale = target.current.getWorldScale(cardWorldScale).x
    if (scale === appliedScale.current) return
    appliedScale.current = scale
    const camera = light.shadow.camera
    camera.left = -SHADOW_HALF_EXTENT * scale
    camera.right = SHADOW_HALF_EXTENT * scale
    camera.top = SHADOW_HALF_EXTENT * scale
    camera.bottom = -SHADOW_HALF_EXTENT * scale
    camera.far = SHADOW_FAR * scale
    camera.updateProjectionMatrix()
  })

  if (!isFound) return null

  return (
    <>
      <object3D ref={target} />
      <directionalLight
        ref={setLight}
        position={LIGHT_POSITION}
        intensity={SHADOW_ONLY_INTENSITY}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.01}
        shadow-bias={-0.0005}
      />
      <mesh position={[0, 0, LIFT_ABOVE_CARD]} receiveShadow>
        <planeGeometry args={[CATCHER_SIZE, CATCHER_SIZE]} />
        <shadowMaterial opacity={SHADOW_OPACITY} />
      </mesh>
    </>
  )
}
