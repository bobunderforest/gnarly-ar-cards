import { Suspense } from 'react'
import type { CardDocument } from '@gnarlycode/ar-cards'
import {
  CardFoundProvider,
  CardScene,
  LightScope,
  LoadingRing,
} from '@gnarlycode/ar-cards/scene'
import {
  ImageTarget,
  ShowOnceFound,
  useImageTarget,
} from '../xr8/image-target.tsx'
import { useDevSettings } from '../dev/dev-settings.ts'
import { PlaySongWhenFound } from '../audio/play-song-when-found.tsx'
import type { CardAssets } from './card-assets.ts'

type Props = {
  card: CardDocument
  assets: CardAssets
}

function ShareFoundWithScene({ children }: { children: React.ReactNode }) {
  const { isFound } = useImageTarget()
  return <CardFoundProvider isFound={isFound}>{children}</CardFoundProvider>
}

export function CardContent({ card, assets }: Props) {
  const { debugOverlay } = useDevSettings()
  const songUrl = assets.songUrlFor(card)

  return (
    <ImageTarget name={card.id} debug={debugOverlay}>
      {songUrl && <PlaySongWhenFound url={songUrl} />}
      <ShowOnceFound>
        <ShareFoundWithScene>
          <LightScope>
            <Suspense fallback={<LoadingRing />}>
              <CardScene card={card} assets={assets.urls} />
            </Suspense>
          </LightScope>
        </ShareFoundWithScene>
      </ShowOnceFound>
    </ImageTarget>
  )
}
