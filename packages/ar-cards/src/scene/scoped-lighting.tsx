import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useFrame } from '@react-three/fiber'
import type { Object3D } from 'three'
import { renderCardLayer } from './shadow-catcher-pass.ts'

const SHARED_LAYER = 0
const FIRST_SCOPE_LAYER = 1
const LAST_SCOPE_LAYER = 29
const TAKE_OVER_RENDERING = 1

type LightScope = { root: Object3D; layer: number }

type ScopeRegistry = {
  add: (root: Object3D) => LightScope
  remove: (scope: LightScope) => void
}

const ScopeRegistryContext = createContext<ScopeRegistry | null>(null)

const firstFreeLayer = (scopes: Set<LightScope>) => {
  const used = new Set([...scopes].map((scope) => scope.layer))
  for (let layer = FIRST_SCOPE_LAYER; layer <= LAST_SCOPE_LAYER; layer++)
    if (!used.has(layer)) return layer
  return LAST_SCOPE_LAYER
}

const isShownInWorld = (object: Object3D) => {
  for (let node: Object3D | null = object; node; node = node.parent)
    if (!node.visible) return false
  return true
}

export function ScopedLightingRenderer({ children }: { children: ReactNode }) {
  const scopes = useRef(new Set<LightScope>())

  const registry = useMemo<ScopeRegistry>(
    () => ({
      add: (root) => {
        const scope = { root, layer: firstFreeLayer(scopes.current) }
        scopes.current.add(scope)
        return scope
      },
      remove: (scope) => void scopes.current.delete(scope),
    }),
    [],
  )

  useFrame(({ gl, scene, camera }) => {
    for (const scope of scopes.current)
      scope.root.traverse((object) => object.layers.set(scope.layer))

    const autoClear = gl.autoClear
    gl.autoClear = false
    gl.clear()
    camera.layers.set(SHARED_LAYER)
    gl.render(scene, camera)
    for (const scope of scopes.current) {
      if (!isShownInWorld(scope.root)) continue
      renderCardLayer({ gl, scene, camera }, scope.root, scope.layer)
    }
    camera.layers.set(SHARED_LAYER)
    gl.autoClear = autoClear
  }, TAKE_OVER_RENDERING)

  return (
    <ScopeRegistryContext.Provider value={registry}>
      {children}
    </ScopeRegistryContext.Provider>
  )
}

export function SingleCardRenderer() {
  useFrame(({ gl, scene, camera }) => {
    renderCardLayer({ gl, scene, camera }, scene, SHARED_LAYER)
  }, TAKE_OVER_RENDERING)

  return null
}

export function LightScope({ children }: { children: ReactNode }) {
  const registry = useContext(ScopeRegistryContext)
  const [root, setRoot] = useState<Object3D | null>(null)

  useEffect(() => {
    if (!registry || !root) return
    const scope = registry.add(root)
    return () => registry.remove(scope)
  }, [registry, root])

  return <group ref={setRoot}>{children}</group>
}

export const lightsEveryScope = (light: Object3D | null) => {
  light?.layers.enableAll()
}
