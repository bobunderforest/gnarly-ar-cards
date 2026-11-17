import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AnimationMixer, Box3, Vector3 } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useImageTarget } from '../xr8/image-target'

type Props = {
  url: string
  largestDimension?: number
  castShadow?: boolean
  receiveShadow?: boolean
}

export function Model({
  url,
  largestDimension = 0.8,
  castShadow = false,
  receiveShadow = false,
}: Props) {
  const gltf = useGLTF(url)
  const { animations } = gltf
  const { isFound } = useImageTarget()

  const ownSceneCopy = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene])

  useEffect(() => {
    ownSceneCopy.traverse((child) => {
      child.castShadow = castShadow
      child.receiveShadow = receiveShadow
    })
  }, [ownSceneCopy, castShadow, receiveShadow])

  const fitToCard = useMemo(() => {
    ownSceneCopy.updateMatrixWorld(true)
    const preciseVertexBounds = new Box3().setFromObject(ownSceneCopy, true)
    const dims = preciseVertexBounds.getSize(new Vector3())
    const scale = largestDimension / Math.max(dims.x, dims.y, dims.z)
    const center = preciseVertexBounds.getCenter(new Vector3())
    const baseOnCardSurface: [number, number, number] = [
      -center.x,
      -preciseVertexBounds.min.y,
      -center.z,
    ]
    return { scale, baseOnCardSurface }
  }, [ownSceneCopy, largestDimension])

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
    <group scale={fitToCard.scale}>
      <primitive object={ownSceneCopy} position={fitToCard.baseOnCardSurface} />
    </group>
  )
}
