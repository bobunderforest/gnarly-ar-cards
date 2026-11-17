import { Environment, Lightformer } from '@react-three/drei'
import {
  sunHighlightPosition,
  type EnvironmentSettings,
} from '../../shared/settings/environment'
import { lightsEveryScope } from './scoped-lighting'

const FACING_UP = -Math.PI / 2
const WORLD_CENTER: [number, number, number] = [0, 0, 0]

export function Lighting({
  environment,
}: {
  environment: EnvironmentSettings
}) {
  return (
    <>
      <ambientLight
        ref={lightsEveryScope}
        intensity={environment.ambientIntensity}
      />
      <Environment
        key={JSON.stringify(environment)}
        resolution={environment.resolution}
      >
        <color attach="background" args={[environment.skyColor]} />
        <Lightformer
          form="circle"
          color={environment.sunColor}
          intensity={environment.sunIntensity}
          position={sunHighlightPosition(environment)}
          scale={environment.sunSize}
          target={WORLD_CENTER}
        />
        <Lightformer
          form="rect"
          color={environment.groundColor}
          intensity={environment.groundIntensity}
          position={[0, -environment.groundDepth, 0]}
          rotation-x={FACING_UP}
          scale={[environment.groundSize, environment.groundSize, 1]}
        />
      </Environment>
    </>
  )
}
