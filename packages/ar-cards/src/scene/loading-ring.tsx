import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'

const TURNS_PER_SECOND = 0.75

export function LoadingRing() {
  const ref = useRef<Mesh>(null)

  useFrame((_, delta) => {
    if (ref.current)
      ref.current.rotation.z -= delta * TURNS_PER_SECOND * Math.PI * 2
  })

  return (
    <mesh ref={ref} position={[0, 0, 0.01]}>
      <torusGeometry args={[0.15, 0.012, 8, 48, Math.PI * 1.5]} />
      <meshBasicMaterial
        color="#ffffff"
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </mesh>
  )
}
