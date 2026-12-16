import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import type { EnvironmentSettings } from '@gnarlycode/ar-cards'
import { Lighting, ScopedLightingRenderer } from '@gnarlycode/ar-cards/scene'
import type { CardAssets } from './cards/card-assets.ts'
import { CardContent } from './cards/card-content.tsx'
import type { CardRegistry } from './cards/card-registry.ts'
import { useDevSettings } from './dev/dev-settings.ts'
import { TrackingReadout } from './xr8/tracking-readout.tsx'
import { xr8Ready, type XR8Api } from './xr8/types.ts'
import { XR8Bridge } from './xr8/xr8-bridge.tsx'

type Props = {
  registry: CardRegistry
  assets: CardAssets
  environment: EnvironmentSettings
}

export function App({ registry, assets, environment }: Props) {
  const [xr8, setXR8] = useState<XR8Api | null>(null)
  const { worldTracking, debugOverlay } = useDevSettings()

  useEffect(() => {
    xr8Ready.then(setXR8)
  }, [])

  if (!xr8) return null

  return (
    <>
      {debugOverlay && <TrackingReadout />}
      <Canvas
        className="r3f-canvas"
        frameloop="never"
        shadows="percentage"
        camera={{ manual: true, near: 0.01, far: 1000 }}
        gl={{ alpha: true }}
      >
        <XR8Bridge
          xr8={xr8}
          imageTargets={registry.imageTargets}
          worldTracking={worldTracking}
        />
        <Lighting environment={environment} />
        <ScopedLightingRenderer>
          {registry.trackedCards.map(({ document }) => (
            <CardContent key={document.id} card={document} assets={assets} />
          ))}
        </ScopedLightingRenderer>
      </Canvas>
    </>
  )
}
