import { engineUrls } from '../engine-urls.ts'

export type Vec3 = { x: number; y: number; z: number }
export type Quat = { x: number; y: number; z: number; w: number }

export type ImageTargetData = {
  name: string
  type: 'PLANAR' | 'CYLINDER' | 'CONICAL'
  imagePath: string
  properties: Record<string, unknown>
  [key: string]: unknown
}

export type ImageTargetDetail = {
  name: string
  type: string
  position: Vec3
  rotation: Quat
  scale: number
  scaledWidth?: number
  scaledHeight?: number
}

type RealityResult = {
  position: Vec3
  rotation: Quat
  intrinsics: number[]
  trackingStatus?: string
  trackingReason?: string
}

export type PipelineModule = {
  name: string
  onStart?: (args: { canvas: HTMLCanvasElement }) => void
  onUpdate?: (args: { processCpuResult: { reality?: RealityResult } }) => void
  onRender?: () => void
  listeners?: { event: string; process: (args: { detail: any }) => void }[]
}

export type XR8Api = {
  addCameraPipelineModules: (modules: unknown[]) => void
  clearCameraPipelineModules: () => void
  run: (args: { canvas: HTMLCanvasElement }) => void
  stop: () => void
  loadChunk: (chunk: { name: string; url?: string }) => Promise<void>
  GlTextureRenderer: { pipelineModule: () => unknown }
  XrController: {
    pipelineModule: () => unknown
    configure: (config: {
      disableWorldTracking?: boolean
      imageTargetData?: ImageTargetData[]
    }) => void
    updateCameraProjectionMatrix: (args: { origin: Vec3; facing: Quat }) => void
  }
}

export type XRExtrasApi = {
  FullWindowCanvas: { pipelineModule: () => unknown }
  Loading: { pipelineModule: () => unknown }
  RuntimeError: { pipelineModule: () => unknown }
}

declare global {
  interface Window {
    XR8?: XR8Api
    XRExtras?: XRExtrasApi
  }
}

const engineLoaded = new Promise<XR8Api>((resolve) => {
  if (window.XR8) resolve(window.XR8)
  else
    window.addEventListener('xrloaded', () => resolve(window.XR8!), {
      once: true,
    })
})

const absoluteUrl = (path: string) => new URL(path, location.href).href

export const xr8Ready = engineLoaded.then(async (xr8) => {
  await xr8.loadChunk({ name: 'slam', url: absoluteUrl(engineUrls.slamChunk) })
  return xr8
})
