import {
  Light,
  Mesh,
  type Camera,
  type DirectionalLight,
  type Object3D,
  type PointLight,
  type Scene,
  type WebGLRenderer,
} from 'three'

const CATCHER_LAYER = 30
const CATCHER_CASTERS_LAYER = 31

const IS_SHADOW_CATCHER = 'isShadowCatcher'
const SKIPS_SHADOW_CATCHER = 'skipsShadowCatcher'

export const shadowCatcherUserData = { [IS_SHADOW_CATCHER]: true }

export const setCastsOnShadowCatcher = (object: Object3D, casts: boolean) => {
  object.userData[SKIPS_SHADOW_CATCHER] = !casts
}

type ShadowLight = PointLight | DirectionalLight

type ShadowParticipants = {
  catchers: Object3D[]
  lights: ShadowLight[]
  castersOnCatcher: Object3D[]
  someCasterSkipsCatcher: boolean
}

const findShadowParticipants = (root: Object3D): ShadowParticipants => {
  const found: ShadowParticipants = {
    catchers: [],
    lights: [],
    castersOnCatcher: [],
    someCasterSkipsCatcher: false,
  }
  root.traverse((object) => {
    if (object.userData[IS_SHADOW_CATCHER]) found.catchers.push(object)
    if (!object.castShadow) return
    if (object instanceof Light) found.lights.push(object as ShadowLight)
    else if (object instanceof Mesh) {
      if (object.userData[SKIPS_SHADOW_CATCHER])
        found.someCasterSkipsCatcher = true
      else found.castersOnCatcher.push(object)
    }
  })
  return found
}

type RenderTarget = {
  gl: WebGLRenderer
  scene: Scene
  camera: Camera
}

const renderOverPreviousPass = ({ gl, scene, camera }: RenderTarget) => {
  const { autoClear } = gl
  const { background } = scene
  gl.autoClear = false
  scene.background = null
  gl.render(scene, camera)
  scene.background = background
  gl.autoClear = autoClear
}

const limitShadowsToCatcherCasters = (light: ShadowLight) => {
  const shadowCameraLayers = light.shadow.camera.layers
  const previousMask = shadowCameraLayers.mask
  shadowCameraLayers.set(CATCHER_CASTERS_LAYER)
  light.layers.enable(CATCHER_LAYER)
  return () => {
    shadowCameraLayers.mask = previousMask
    light.layers.disable(CATCHER_LAYER)
  }
}

const renderCatchers = (
  target: RenderTarget,
  { lights, castersOnCatcher }: ShadowParticipants,
) => {
  const restoreLights = lights.map(limitShadowsToCatcherCasters)
  castersOnCatcher.forEach(({ layers }) => layers.enable(CATCHER_CASTERS_LAYER))
  target.camera.layers.set(CATCHER_LAYER)
  renderOverPreviousPass(target)
  castersOnCatcher.forEach(({ layers }) =>
    layers.disable(CATCHER_CASTERS_LAYER),
  )
  restoreLights.forEach((restore) => restore())
}

export const renderCardLayer = (
  target: RenderTarget,
  root: Object3D,
  layer: number,
) => {
  const { gl, scene, camera } = target
  const participants = findShadowParticipants(root)
  const { catchers, someCasterSkipsCatcher } = participants
  const needsCatcherPass = catchers.length > 0 && someCasterSkipsCatcher

  const moveCatchersTo = (catcherLayer: number) =>
    catchers.forEach(({ layers }) => layers.set(catcherLayer))

  if (needsCatcherPass) moveCatchersTo(CATCHER_LAYER)
  camera.layers.set(layer)
  gl.render(scene, camera)
  if (!needsCatcherPass) return

  renderCatchers(target, participants)
  moveCatchersTo(layer)
  camera.layers.set(layer)
}
