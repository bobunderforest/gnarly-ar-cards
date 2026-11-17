import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  Line,
  LineDashedMaterial,
  Vector3,
} from 'three'
import { useSceneObjectRegistry } from '../../../../src/scene/scene-object-registry'

const DASH_SIZE = 0.03
const TARGET_POINT_INDEX = 1

const targetWorld = new Vector3()

export function AimLine({
  targetId,
  color,
}: {
  targetId: string
  color: string
}) {
  const registry = useSceneObjectRegistry()

  const line = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(6), 3),
    )
    const material = new LineDashedMaterial({
      dashSize: DASH_SIZE,
      gapSize: DASH_SIZE,
    })
    return new Line(geometry, material)
  }, [])

  useEffect(() => {
    line.material.color.set(color)
  }, [line, color])

  useEffect(
    () => () => {
      line.geometry.dispose()
      line.material.dispose()
    },
    [line],
  )

  useFrame(() => {
    const target = registry.find(targetId)
    if (!target || !line.parent) return
    target.getWorldPosition(targetWorld)
    const local = line.parent.worldToLocal(targetWorld)
    const positions = line.geometry.getAttribute('position') as BufferAttribute
    positions.setXYZ(TARGET_POINT_INDEX, local.x, local.y, local.z)
    positions.needsUpdate = true
    line.geometry.computeBoundingSphere()
    line.computeLineDistances()
  })

  return <primitive object={line} />
}
