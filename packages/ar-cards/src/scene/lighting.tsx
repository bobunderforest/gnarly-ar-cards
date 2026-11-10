import { Environment, Lightformer } from '@react-three/drei'

const SKY_COLOR = '#9fd3ff'
const SUN_COLOR = '#fff1c9'
const GROUND_COLOR = '#8fbf6a'

const SUN_POSITION: [number, number, number] = [4, 6, 3]

export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight
        position={SUN_POSITION}
        color={SUN_COLOR}
        intensity={1.2}
      />
      <Environment resolution={256}>
        <color attach="background" args={[SKY_COLOR]} />
        <Lightformer
          form="circle"
          color={SUN_COLOR}
          intensity={8}
          position={SUN_POSITION}
          scale={2}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          color={GROUND_COLOR}
          intensity={1}
          position={[0, -5, 0]}
          rotation-x={-Math.PI / 2}
          scale={[40, 40, 1]}
        />
      </Environment>
    </>
  )
}
