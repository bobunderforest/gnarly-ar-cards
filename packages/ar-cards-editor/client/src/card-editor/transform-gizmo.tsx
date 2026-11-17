import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { Mesh, Vector3, type Camera, type Object3D } from 'three'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import type { GizmoMode } from './editor-store'

type CameraControls = { enabled: boolean }

const axisIndexByHandleName: Record<string, number> = { X: 0, Y: 1, Z: 2 }
const NEGATIVE_SIDE_THRESHOLD = -0.2

const sitsOnNegativeSideOfItsAxis = (handle: Mesh) => {
  const axisIndex = axisIndexByHandleName[handle.name]
  if (axisIndex === undefined) return false
  handle.geometry.computeBoundingBox()
  const center = handle.geometry.boundingBox!.getCenter(new Vector3())
  return center.getComponent(axisIndex) < NEGATIVE_SIDE_THRESHOLD
}

const removeNegativeAxisHandles = (helper: Object3D) => {
  const negativeHandles: Mesh[] = []
  helper.traverse((child) => {
    if (child instanceof Mesh && sitsOnNegativeSideOfItsAxis(child))
      negativeHandles.push(child)
  })
  for (const handle of negativeHandles) {
    handle.removeFromParent()
    handle.geometry.dispose()
  }
}

const createPositiveOnlyControls = (camera: Camera, canvas: HTMLElement) => {
  const controls = new TransformControls(camera, canvas)
  removeNegativeAxisHandles(controls.getHelper())
  return controls
}

type Props = {
  object: Object3D
  mode: GizmoMode
  size: number
  handleUnderPointer: RefObject<boolean>
  onObjectChange: () => void
}

export function TransformGizmo({
  object,
  mode,
  size,
  handleUnderPointer,
  onObjectChange,
}: Props) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const scene = useThree((state) => state.scene)
  const cameraControls = useThree(
    (state) => state.controls as CameraControls | null,
  )

  const latestOnObjectChange = useRef(onObjectChange)
  latestOnObjectChange.current = onObjectChange

  const controls = useMemo(
    () => createPositiveOnlyControls(camera, canvas),
    [camera, canvas],
  )

  useEffect(() => {
    const helper = controls.getHelper()
    scene.add(helper)
    return () => {
      scene.remove(helper)
      controls.dispose()
    }
  }, [controls, scene])

  useEffect(() => {
    controls.attach(object)
    return () => void controls.detach()
  }, [controls, object])

  useEffect(() => {
    controls.setMode(mode)
    controls.setSize(size)
  }, [controls, mode, size])

  useEffect(() => {
    const pauseCameraWhileDragging = ({ value }: { value: unknown }) => {
      if (cameraControls) cameraControls.enabled = !value
    }
    const reportObjectChange = () => latestOnObjectChange.current()
    const forgetPreviousPress = () => {
      handleUnderPointer.current = false
    }
    const rememberHandlePressed = () => {
      handleUnderPointer.current = true
    }
    const beforeGizmoSeesPress = { capture: true }
    canvas.addEventListener(
      'pointerdown',
      forgetPreviousPress,
      beforeGizmoSeesPress,
    )
    controls.addEventListener('dragging-changed', pauseCameraWhileDragging)
    controls.addEventListener('objectChange', reportObjectChange)
    controls.addEventListener('mouseDown', rememberHandlePressed)
    return () => {
      canvas.removeEventListener(
        'pointerdown',
        forgetPreviousPress,
        beforeGizmoSeesPress,
      )
      controls.removeEventListener('dragging-changed', pauseCameraWhileDragging)
      controls.removeEventListener('objectChange', reportObjectChange)
      controls.removeEventListener('mouseDown', rememberHandlePressed)
    }
  }, [controls, canvas, cameraControls, handleUnderPointer])

  return null
}
