import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import type { Vector3Tuple } from '@gnarlycode/ar-cards'
import {
  draggedAssetFile,
  isDraggingAsset,
} from '../../content-drawer/asset-drag'
import { useEditorStore } from '../state/editor-store'

const GROUND = new Plane(new Vector3(0, 1, 0), 0)
const POSITION_DECIMALS = 3

const roundedPosition = (point: Vector3): Vector3Tuple => [
  Number(point.x.toFixed(POSITION_DECIMALS)),
  0,
  Number(point.z.toFixed(POSITION_DECIMALS)),
]

export function ModelDropTarget() {
  const store = useEditorStore()
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)

  useEffect(() => {
    const raycaster = new Raycaster()
    const pointer = new Vector2()
    const hit = new Vector3()

    const groundPointUnder = (event: DragEvent): Vector3Tuple => {
      const bounds = canvas.getBoundingClientRect()
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
      )
      raycaster.setFromCamera(pointer, camera)
      const groundHit = raycaster.ray.intersectPlane(GROUND, hit)
      return groundHit ? roundedPosition(groundHit) : [0, 0, 0]
    }

    const allowModelDrop = (event: DragEvent) => {
      if (!isDraggingAsset(event, 'model')) return
      event.preventDefault()
      event.dataTransfer!.dropEffect = 'copy'
    }

    const placeDroppedModel = (event: DragEvent) => {
      const file = draggedAssetFile(event, 'model')
      if (!file) return
      event.preventDefault()
      store.setDraggedAssetKind(null)
      store.addModelObject(file, groundPointUnder(event))
    }

    canvas.addEventListener('dragenter', allowModelDrop)
    canvas.addEventListener('dragover', allowModelDrop)
    canvas.addEventListener('drop', placeDroppedModel)
    return () => {
      canvas.removeEventListener('dragenter', allowModelDrop)
      canvas.removeEventListener('dragover', allowModelDrop)
      canvas.removeEventListener('drop', placeDroppedModel)
    }
  }, [camera, canvas, store])

  return null
}
