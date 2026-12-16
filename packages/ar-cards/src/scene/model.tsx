import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AnimationMixer, Box3, Vector3 } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useIsCardFound } from './card-found.tsx'
import { showInsideOnly } from './inside-only.ts'
import { setCastsOnShadowCatcher } from './shadow-catcher-pass.ts'

type Props = {
  url: string
  largestDimension?: number
  insideOnly?: boolean
  castShadow?: boolean
  castOnCatcher?: boolean
  receiveShadow?: boolean
}

export function Model({
  url,
  largestDimension = 0.8,
  insideOnly = false,
  castShadow = false,
  castOnCatcher = true,
  receiveShadow = false,
}: Props) {
  const gltf = useGLTF(url)
  const { animations } = gltf
  const isFound = useIsCardFound()

  const ownSceneCopy = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene])

  useEffect(() => {
    ownSceneCopy.traverse((child) => {
      child.castShadow = castShadow
      child.receiveShadow = receiveShadow
      setCastsOnShadowCatcher(child, castOnCatcher)
    })
  }, [ownSceneCopy, castShadow, castOnCatcher, receiveShadow])

  useLayoutEffect(() => {
    if (insideOnly) return showInsideOnly(ownSceneCopy)
  }, [ownSceneCopy, insideOnly])

  const restPose = useMemo(() => {
    ownSceneCopy.updateMatrixWorld(true)
    const preciseVertexBounds = new Box3().setFromObject(ownSceneCopy, true)
    const dims = preciseVertexBounds.getSize(new Vector3())
    const center = preciseVertexBounds.getCenter(new Vector3())
    const baseOnCardSurface: [number, number, number] = [
      -center.x,
      -preciseVertexBounds.min.y,
      -center.z,
    ]
    return {
      largestDimension: Math.max(dims.x, dims.y, dims.z),
      baseOnCardSurface,
    }
  }, [ownSceneCopy])

  const mixer = useMemo(() => {
    const mixer = new AnimationMixer(ownSceneCopy)
    animations.forEach((clip) => mixer.clipAction(clip).play())
    return mixer
  }, [ownSceneCopy, animations])

  useEffect(() => {
    if (isFound) mixer.setTime(0)
  }, [isFound, mixer])

  useEffect(() => () => void mixer.stopAllAction(), [mixer])

  useFrame((_, delta) => {
    if (isFound) mixer.update(delta)
  })

  return (
    <group scale={largestDimension / restPose.largestDimension}>
      <primitive object={ownSceneCopy} position={restPose.baseOnCardSurface} />
    </group>
  )
}
