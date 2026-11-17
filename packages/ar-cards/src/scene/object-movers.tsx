import { useCallback, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group } from 'three'
import { componentOf } from '../../shared/card/document'
import type { SceneObject } from '../../shared/card/schema'
import { useSceneObjectRegistry } from './scene-object-registry'

export function ObjectMovers({
  object,
  children,
}: {
  object: SceneObject
  children: ReactNode
}) {
  const group = useRef<Group>(null)
  const registry = useSceneObjectRegistry()
  const register = useCallback(
    (target: Group | null) => {
      group.current = target
      registry.register(object.id, target)
    },
    [object.id, registry],
  )
  const elapsed = useRef(0)
  const rotation = componentOf(object, 'rotationMover')
  const linear = componentOf(object, 'linearMover')

  useFrame((_, delta) => {
    const target = group.current
    if (!target) return
    elapsed.current += delta
    target.rotation.set(0, 0, 0)
    target.position.set(0, 0, 0)
    if (rotation?.enabled) {
      const degrees =
        (elapsed.current * rotation.speed + rotation.phaseDegrees) % 360
      target.rotation[rotation.axis] = MathUtils.degToRad(degrees)
    }
    if (linear?.enabled && linear.duration > 0) {
      const phase =
        (elapsed.current / linear.duration) * Math.PI * 2 +
        MathUtils.degToRad(linear.phaseDegrees)
      const travel = (1 - Math.cos(phase)) / 2
      target.position.set(
        linear.offsetX * travel,
        linear.offsetY * travel,
        linear.offsetZ * travel,
      )
    }
  })

  return <group ref={register}>{children}</group>
}
