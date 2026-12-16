import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { emitImageTarget } from './image-target-events.ts'
import { reportWorldTrackingStatus } from './world-tracking-status.ts'
import type {
  ImageTargetData,
  ImageTargetDetail,
  PipelineModule,
  XR8Api,
} from './types.ts'

const STARTING_CAMERA_HEIGHT = 1.5
const MILLISECONDS_PER_SECOND = 1000

type Props = {
  xr8: XR8Api
  imageTargets: ImageTargetData[]
  worldTracking: boolean
}

export function XR8Bridge({ xr8, imageTargets, worldTracking }: Props) {
  const camera = useThree((s) => s.camera)
  const advance = useThree((s) => s.advance)

  useEffect(() => {
    const canvas = document.getElementById('camerafeed') as HTMLCanvasElement
    const { XRExtras } = window

    xr8.XrController.configure({
      disableWorldTracking: !worldTracking,
      imageTargetData: imageTargets,
    })
    camera.position.set(0, STARTING_CAMERA_HEIGHT, 0)
    camera.quaternion.identity()

    const forward = (event: 'found' | 'updated' | 'lost') => ({
      event: `reality.image${event}`,
      process: ({ detail }: { detail: any }) => emitImageTarget(event, detail),
    })

    const bridge: PipelineModule = {
      name: 'r3f-bridge',
      onStart: () => {
        xr8.XrController.updateCameraProjectionMatrix({
          origin: camera.position,
          facing: camera.quaternion,
        })
      },
      onUpdate: ({ processCpuResult }) => {
        const reality = processCpuResult.reality
        if (!reality?.intrinsics) return
        const {
          position,
          rotation,
          intrinsics,
          trackingStatus,
          trackingReason,
        } = reality
        reportWorldTrackingStatus(
          [trackingStatus ?? 'no status', trackingReason]
            .filter(Boolean)
            .join(' / '),
        )
        camera.projectionMatrix.fromArray(intrinsics)
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
        camera.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w)
        camera.position.set(position.x, position.y, position.z)
      },
      onRender: () => {
        advance(performance.now() / MILLISECONDS_PER_SECOND)
      },
      listeners: [forward('found'), forward('updated'), forward('lost')],
    }

    xr8.addCameraPipelineModules([
      xr8.GlTextureRenderer.pipelineModule(),
      xr8.XrController.pipelineModule(),
      ...(XRExtras
        ? [
            XRExtras.FullWindowCanvas.pipelineModule(),
            XRExtras.Loading.pipelineModule(),
            XRExtras.RuntimeError.pipelineModule(),
          ]
        : []),
      bridge,
    ])
    xr8.run({ canvas })

    return () => {
      xr8.stop()
      xr8.clearCameraPipelineModules()
      imageTargets.forEach(({ name }) =>
        emitImageTarget('lost', { name } as ImageTargetDetail),
      )
      reportWorldTrackingStatus('restarting')
    }
  }, [xr8, imageTargets, worldTracking, camera, advance])

  return null
}
